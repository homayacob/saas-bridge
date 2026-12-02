"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { MessageSquareQuote, Play, ShieldCheck, ThumbsDown, ThumbsUp, HelpCircle } from "lucide-react";
import { useRef } from "react";

/** Layered, pointer-tilting preview of a Satış Kiti (illustrative numbers from the formula sheet's worked example). */
export function KitPreview() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [10, -10]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-14, 14]), { stiffness: 120, damping: 18 });

  function onMove(e: React.PointerEvent) {
    if (reduce || !ref.current || e.pointerType !== "mouse") return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={() => {
        px.set(0);
        py.set(0);
      }}
      className="relative mx-auto h-[420px] w-full max-w-[440px] sm:h-[460px]"
      style={{ perspective: 1100 }}
    >
      <p className="sr-only">
        Örnek Satış Kiti önizlemesi: önerilen fiyat 4.400 TL, müşteri sesi özetleri ve 6 saniyelik altyazılı ürün videosu.
      </p>
      <motion.div
        aria-hidden
        className="absolute inset-0"
        style={{ rotateX: reduce ? 0 : rx, rotateY: reduce ? -12 : ry, transformStyle: "preserve-3d" }}
        animate={reduce ? undefined : { y: [0, -8, 0] }}
        transition={reduce ? undefined : { duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* back: video card */}
        <div
          className="absolute right-0 top-0 w-[62%] rounded-2xl border border-line bg-white p-3 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)]"
          style={{ transform: "translateZ(-70px) rotate(4deg)" }}
        >
          <div className="relative aspect-[4/5] overflow-hidden rounded-xl bg-[radial-gradient(circle_at_30%_25%,#2a3a66,#0f172a_70%)]">
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(transparent,rgba(212,181,103,0.25))]" />
            <span className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy">
              <Play size={20} fill="currentColor" />
            </span>
            <span className="absolute bottom-2 left-2 right-2 rounded bg-navy/80 px-2 py-1 text-center text-[11px] font-medium text-white">
              IP67 su ve toz geçirmez
            </span>
          </div>
          <p className="mt-2 text-[11px] font-semibold text-navy">Ürün videosu · 6 sn · altyazılı</p>
        </div>

        {/* middle: customer voice */}
        <div
          className="absolute left-0 top-[22%] w-[68%] rounded-2xl border border-line bg-white p-4 shadow-[0_24px_60px_-24px_rgba(15,23,42,0.35)]"
          style={{ transform: "translateZ(0px) rotate(-3deg)" }}
        >
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brass">
            <MessageSquareQuote size={13} /> Müşteri sesi
          </p>
          <ul className="mt-2 space-y-1.5 text-[12px] text-ink">
            <li className="flex items-center gap-1.5"><ThumbsUp size={13} className="text-teal" /> Ses gücü boyutuna göre yüksek <span className="ml-auto rounded bg-mist px-1 text-[10px] text-navy-2">S2</span></li>
            <li className="flex items-center gap-1.5"><ThumbsUp size={13} className="text-teal" /> Suya dayanıklılık güven veriyor <span className="ml-auto rounded bg-mist px-1 text-[10px] text-navy-2">S3</span></li>
            <li className="flex items-center gap-1.5"><ThumbsDown size={13} className="text-brick" /> Adaptör kutudan çıkmıyor <span className="ml-auto rounded bg-mist px-1 text-[10px] text-navy-2">S2</span></li>
            <li className="flex items-center gap-1.5"><HelpCircle size={13} className="text-navy-2" /> İki hoparlör bağlanır mı? <span className="ml-auto rounded bg-mist px-1 text-[10px] text-navy-2">S4</span></li>
          </ul>
        </div>

        {/* front: market card */}
        <div
          className="absolute bottom-0 right-[4%] w-[74%] rounded-2xl bg-navy p-4 text-white shadow-[0_30px_70px_-20px_rgba(15,23,42,0.6)]"
          style={{ transform: "translateZ(80px) rotate(2deg)" }}
        >
          <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/70">Pazar kartı · önerilen fiyat</p>
          <p className="tnum mt-1 font-display text-4xl font-semibold text-brass-light">4.400 TL</p>
          <div className="relative mt-4 h-1.5 rounded-full bg-white/15">
            <div className="absolute inset-y-0 left-[20%] right-[22%] rounded-full bg-white/35" />
            <span className="absolute -top-1.5 left-[62%] h-4 w-0.5 bg-white" />
            <span className="absolute -top-1.5 left-[48%] h-4 w-0.5 bg-brass-light" />
          </div>
          <div className="tnum mt-1.5 flex justify-between text-[10px] text-white/70">
            <span>4.299</span>
            <span>medyan 4.399</span>
            <span>4.599</span>
          </div>
          <p className="mt-3 inline-flex items-center gap-1 rounded-full border border-white/25 px-2 py-0.5 text-[10px] text-white/85">
            <ShieldCheck size={11} /> İnsan onayı gerekir
          </p>
        </div>
      </motion.div>
      <p className="absolute -bottom-6 left-0 right-0 text-center text-[11px] text-muted">Örnek önizleme · gösterim amaçlı rakamlar</p>
    </div>
  );
}
