"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BrainCircuit, CheckCircle2, PackageSearch, WandSparkles } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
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

function Station({ icon, name, role, value, sub, busy, done }: { icon: ReactNode; name: string; role: string; value: string; sub: string; busy: boolean; done: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div
      className={cn(
        "relative min-w-0 rounded-2xl border p-3 transition-colors duration-300 sm:p-5",
        busy ? "border-brass-light/70 bg-white/[0.09]" : done ? "border-white/25 bg-white/[0.06]" : "border-white/15 bg-white/[0.04]",
      )}
    >
      {busy && !reduce && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-brass-light/60"
          animate={{ opacity: [0.25, 0.8, 0.25] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
      )}
      <div className="flex items-center gap-3">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:h-11 sm:w-11", busy ? "bg-brass-light text-navy" : "bg-white/10 text-brass-light")}>
          {icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-base font-semibold leading-tight text-white sm:text-lg">{name}</p>
          <p className="hidden text-xs text-white/70 sm:block">{role}</p>
        </div>
        <p className="tnum shrink-0 font-display text-2xl font-semibold text-brass-light md:hidden">{value}</p>
      </div>
      <p className="tnum mt-4 hidden font-display text-4xl font-semibold text-brass-light md:block">{value}</p>
      <p className="mt-2 line-clamp-2 text-sm text-white/85 md:mt-1 md:min-h-10">{sub}</p>
    </div>
  );
}

function Beam({ active }: { active: boolean }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="flex items-center justify-center">
      <div className="relative h-5 w-[2px] overflow-hidden rounded-full bg-white/15 md:h-[2px] md:w-full">
        {active && !reduce && (
          <>
            <motion.span
              className="absolute left-0 h-5 w-[2px] rounded-full bg-gradient-to-b from-transparent via-brass-light to-transparent md:hidden"
              initial={{ top: "-40%" }}
              animate={{ top: "110%" }}
              transition={{ duration: 1.1, repeat: Infinity, ease: "easeOut" }}
            />
            <motion.span
              className="absolute top-0 hidden h-[2px] w-12 rounded-full bg-gradient-to-r from-transparent via-brass-light to-transparent md:block"
              initial={{ left: "-30%" }}
              animate={{ left: "110%" }}
              transition={{ duration: 1.1, repeat: Infinity, ease: "easeOut" }}
            />
          </>
        )}
      </div>
    </div>
  );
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

  return (
    <section aria-labelledby="sahne-title" className="navy-sheen overflow-hidden rounded-3xl border border-navy p-4 text-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.8)] sm:p-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-brass-light">
            <span aria-hidden className="relative flex h-2.5 w-2.5">
              {!reduce && <motion.span className="absolute inset-0 rounded-full bg-teal" animate={{ scale: [1, 2.2], opacity: [0.6, 0] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }} />}
              <span className="relative h-2.5 w-2.5 rounded-full bg-[#2dd4bf]" />
            </span>
            Canlı · ajan çalışıyor
          </p>
          <h2 id="sahne-title" className="mt-1 font-display text-2xl font-semibold sm:text-3xl">Ajan sahnesi</h2>
        </div>
        <p className="tnum font-display text-3xl font-semibold text-white sm:text-4xl" aria-label={`Geçen süre ${secs(elapsed)}`}>
          {secs(elapsed)}
        </p>
      </div>

      <div className="mt-5 grid gap-1 md:grid-cols-[1fr_56px_1fr_56px_1fr] md:items-center md:gap-0">
        <Station
          icon={<PackageSearch aria-hidden size={22} />}
          name="Scrape.do"
          role="Veriyi canlı getirir"
          value={`${d.ok}/${Math.max(d.total, 1)}`}
          sub={d.pending.length ? `${d.pending[0].site} · ${d.pending[0].purpose} taranıyor…` : d.failed ? `${d.failed} kaynak yanıt vermedi` : "Kaynaklar alındı"}
          busy={d.scrapeBusy}
          done={!d.scrapeBusy && d.ok > 0}
        />
        <Beam active={d.scrapeBusy || d.wiroBusy} />
        <Station
          icon={<BrainCircuit aria-hidden size={22} />}
          name="Wiro"
          role="Yönetir, seçer, analiz eder"
          value={`${kit.wiro.calls} çağrı`}
          sub={d.wiroBusy ? `${d.wiroStep}…` : kit.wiro.calls ? `Son adım: ${d.wiroStep}` : "Bekliyor"}
          busy={d.wiroBusy}
          done={!d.wiroBusy && kit.wiro.calls > 0}
        />
        <Beam active={d.falBusy || d.wiroBusy} />
        <Station
          icon={<WandSparkles aria-hidden size={22} />}
          name="fal"
          role="Görsel ve video üretir"
          value={d.videoText === "hazır" ? "Video hazır" : d.sceneText === "hazır" ? "Sahne hazır" : "Medya"}
          sub={`Sahne ${d.sceneText} · Video ${d.videoText}`}
          busy={d.falBusy}
          done={d.sceneText === "hazır"}
        />
      </div>

      <div className="mt-5 min-h-12 rounded-xl border border-white/15 bg-black/20 px-4 py-3" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          {last && (
            <motion.p
              key={kit.log.length}
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className={cn("font-mono text-[15px] leading-6 sm:text-base", last.level === "warn" ? "text-[#fca5a5]" : last.level === "ok" ? "text-[#5eead4]" : "text-white")}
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
