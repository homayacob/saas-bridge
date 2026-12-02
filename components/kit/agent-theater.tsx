"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrainCircuit, Check, CheckCircle2, LoaderCircle, PackageSearch, WandSparkles } from "lucide-react";
import { useEffect, useState } from "react";
import type { Kit } from "@/lib/types";
import { cn } from "../format";

function useElapsed(kit: Kit, live: boolean) {
  const running = kit.status === "running" && live;
  const last = kit.log.length ? kit.log[kit.log.length - 1].t : 0;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, [running]);
  if (!running) return last;
  return Math.max(last, now - new Date(kit.createdAt).getTime());
}


type StepState = "done" | "running" | "idle" | "failed";
interface Step { label: string; running: string; done: string; who: string; state: StepState }

/** Plain-language steps derived from the live kit. */
function deriveSteps(kit: Kit): Step[] {
  const running = kit.status === "running";
  const later = kit.phase === "content" || kit.phase === "video";
  const n = kit.media.nodes;
  const v = kit.media.video;
  const s1 = !!kit.product;
  const s2 = kit.offers.length > 0 || later || !running;
  const s3 = !!kit.voice || later || !running;
  const s4 = (!!kit.copy && n.scene !== "running" && n.scene !== "idle") || !running;
  const s5: StepState = v?.url || n.video === "done" ? "done" : n.video === "failed" ? "failed" : "idle";
  const st = (ok: boolean): StepState => (ok ? "done" : "idle");
  return [
    { label: "Ürün sayfası okunuyor", running: "Ürün sayfası okunuyor", done: "Ürün sayfası okundu", who: "Scrape.do + Wiro", state: st(s1) },
    { label: "Rakip fiyatlar bulunuyor", running: "Rakip fiyatlar bulunuyor", done: "Rakip fiyatlar bulundu", who: "Akakçe · mağazalar", state: st(s2) },
    { label: "Yorumlar ve haberler", running: "Yorumlar ve haberler analiz ediliyor", done: "Yorumlar ve haberler analiz edildi", who: "Wiro", state: st(s3) },
    { label: "Metin ve görseller", running: "Metin ve görseller hazırlanıyor", done: "Metin ve görseller hazır", who: "Wiro + fal", state: st(s4) },
    { label: "Video", running: "Video üretiliyor", done: "Video hazır", who: "fal · 6 sn", state: s5 },
  ];
}

const secs = (ms: number) => `${Math.max(0, Math.round(ms / 1000))} sn`;

function derive(kit: Kit) {
  const ok = kit.sources.filter((s) => s.status === "ok").length;
  const pending = kit.sources.filter((s) => s.status === "pending");
  const failed = kit.sources.filter((s) => s.status === "failed").length;
  const lastWiro = [...kit.log].reverse().find((l) => l.msg.startsWith("Wiro ·"));
  const wiroBusy = !!lastWiro && lastWiro.msg.endsWith("…") && kit.status === "running";
  const n = kit.media.nodes;
  const v = kit.media.video;
  const videoText = v?.url ? "hazır" : v && v.status !== "FAILED" ? "işleniyor" : n.video === "failed" ? "üretilemedi" : "bekliyor";
  const sceneText = n.scene === "done" ? "hazır" : n.scene === "running" ? "üretiliyor" : n.scene === "failed" ? "üretilemedi" : "bekliyor";
  const falBusy = n.scene === "running" || n.detail === "running" || (!!v && !v.url && v.status !== "FAILED");
  return {
    ok, pending, failed, total: kit.sources.length,
    scrapeBusy: pending.length > 0,
    wiroBusy, wiroStep: lastWiro?.msg.replace(/^Wiro · /, "").replace(/…$/, "").replace(/ tamam \(.*\)$/, "") ?? "bekliyor",
    falBusy, sceneText, videoText,
  };
}

/** Live "agent theater": Scrape.do → Wiro → fal with live counters. Compact summary once the kit is done. */
export function AgentTheater({ kit, live = false }: { kit: Kit; live?: boolean }) {
  const reduce = useReducedMotion();
  const d = derive(kit);
  const elapsed = useElapsed(kit, live);
  const last = kit.log[kit.log.length - 1];
  const running = kit.status === "running";

  if (!running) {
    return (
      <section aria-label="Ajan özeti" className="rounded-2xl border border-line bg-white px-4 py-3 sm:px-5">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink">
          <span className="inline-flex items-center gap-1.5 font-semibold text-teal">
            <CheckCircle2 aria-hidden size={16} /> {kit.status === "error" ? "Kısmen tamamlandı" : "Ajan tamamladı"}
          </span>
          <span className="tnum text-muted">{secs(elapsed)}</span>
          <span aria-hidden className="text-line">|</span>
          <span><b className="tnum">{d.ok}</b>/{d.total} canlı kaynak · Scrape.do</span>
          <span aria-hidden className="text-line">|</span>
          <span><b className="tnum">{kit.wiro.calls}</b> Wiro çağrısı</span>
          <span aria-hidden className="text-line">|</span>
          <span>fal: sahne {d.sceneText}, video {d.videoText}</span>
        </p>
      </section>
    );
  }

  const steps = deriveSteps(kit);
  const current = steps.findIndex((st) => st.state !== "done");
  return (
    <section aria-labelledby="sahne-title" className="navy-sheen overflow-hidden rounded-2xl border border-navy p-4 text-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.8)] sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">
            <span aria-hidden className="relative flex h-2.5 w-2.5">
              {!reduce && <motion.span className="absolute inset-0 rounded-full bg-teal" animate={{ scale: [1, 2.2], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />}
              <span className="relative h-2.5 w-2.5 rounded-full bg-[#2dd4bf]" />
            </span>
            Canlı · ajan çalışıyor
          </p>
          <h2 id="sahne-title" className="mt-1 font-display text-2xl font-semibold sm:text-3xl">
            {current >= 0 ? steps[current].running : "Son dokunuşlar"}
          </h2>
          <p className="mt-1 text-sm text-white/75">Genelde 40–70 sn sürer · video arka planda tamamlanır.</p>
        </div>
        <p className="tnum font-display text-3xl font-semibold text-white sm:text-4xl" aria-label={`Geçen süre ${secs(elapsed)}`}>
          {secs(elapsed)}
        </p>
      </div>

      <ol className="mt-5 grid gap-2 md:grid-cols-5" aria-label="Ajan adımları">
        {steps.map((st, i) => {
          const on = i === current;
          return (
            <li
              key={st.label}
              aria-current={on ? "step" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors duration-300 md:flex-col md:items-start md:gap-2 md:py-3",
                on ? "border-brass-light/70 bg-white/[0.1]" : st.state === "done" ? "border-white/20 bg-white/[0.05]" : "border-white/10 bg-transparent",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold",
                  st.state === "done" ? "bg-teal text-white" : on ? "bg-brass-light text-navy" : st.state === "failed" ? "bg-brick text-white" : "bg-white/10 text-white/70",
                )}
              >
                {st.state === "done" ? <Check size={16} /> : on ? <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={cn("block text-[15px] font-semibold leading-snug", on || st.state === "done" ? "text-white" : "text-white/70")}>
                  {st.state === "done" ? st.done : st.label}
                </span>
                <span className="block text-xs text-white/70">{st.who}</span>
              </span>
              <span className="sr-only">{st.state === "done" ? "tamamlandı" : on ? "sürüyor" : st.state === "failed" ? "başarısız" : "bekliyor"}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-wrap gap-2 text-xs text-white/85" aria-label="Sponsor istasyonları">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1">
          <PackageSearch aria-hidden size={14} className="text-brass-light" /> Scrape.do · <b className="tnum">{d.ok}/{Math.max(d.total, 1)}</b> canlı kaynak
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1">
          <BrainCircuit aria-hidden size={14} className="text-brass-light" /> Wiro · <b className="tnum">{kit.wiro.calls}</b> çağrı
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1">
          <WandSparkles aria-hidden size={14} className="text-brass-light" /> fal · sahne {d.sceneText}, video {d.videoText}
        </span>
      </div>

      <div className="mt-3 min-h-11 rounded-xl border border-white/15 bg-black/20 px-4 py-2.5" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {last && (
            <motion.p
              key={kit.log.length}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={cn("font-mono text-[13px] leading-6 sm:text-sm", last.level === "warn" ? "text-[#fca5a5]" : last.level === "ok" ? "text-[#5eead4]" : "text-white")}
            >
              <span className="tnum mr-3 text-white/60">{(last.t / 1000).toFixed(1)}s</span>
              {last.msg}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
