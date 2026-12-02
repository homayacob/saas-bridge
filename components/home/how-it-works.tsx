"use client";

import { motion, useReducedMotion } from "motion/react";
import { BrainCircuit, PackageSearch, WandSparkles } from "lucide-react";
import { Fragment } from "react";

const STEPS = [
  {
    icon: PackageSearch,
    title: "Topla",
    who: "Scrape.do",
    text: "Ürün sayfanız, fiyat karşılaştırma ve yorum sayfaları istek anında canlı taranır. Önceden kaydedilmiş veri yok.",
  },
  {
    icon: BrainCircuit,
    title: "Analiz et",
    who: "Wiro",
    text: "Wiro ajanı kaynakları seçer, fiyat ve stokları çıkarır, yorumları ve soruları özetler; her içgörü kaynağına bağlanır.",
  },
  {
    icon: WandSparkles,
    title: "Hazırla",
    who: "fal",
    text: "Gerçek ürün fotoğrafından kullanım sahnesi ve 6 saniyelik altyazılı video. Ürün hiçbir karede değiştirilmez.",
  },
];

/** Animated beam between stations (inspired by Magic UI / 21st.dev animated beam). */
function Beam({ delay }: { delay: number }) {
  const reduce = useReducedMotion();
  return (
    <div aria-hidden className="flex items-center justify-center py-2 md:px-0 md:py-0">
      <div className="relative h-10 w-[2px] rounded-full bg-line md:h-[2px] md:w-full">
        {!reduce && (
          <>
            <motion.span
              className="absolute left-1/2 h-6 w-[2px] -translate-x-1/2 rounded-full bg-gradient-to-b from-transparent via-brass to-transparent md:hidden"
              initial={{ top: "-30%" }}
              animate={{ top: "100%" }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut", delay }}
            />
            <motion.span
              className="absolute top-1/2 hidden h-[2px] w-16 -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-brass to-transparent md:block"
              initial={{ left: "-20%" }}
              animate={{ left: "100%" }}
              transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut", delay }}
            />
          </>
        )}
      </div>
    </div>
  );
}

export function HowItWorks() {
  const reduce = useReducedMotion();
  return (
    <ol className="mt-10 grid items-stretch gap-0 md:grid-cols-[1fr_64px_1fr_64px_1fr]">
      {STEPS.map((s, i) => (
        <Fragment key={s.title}>
          {i > 0 && (
            <li aria-hidden className="list-none self-center">
              <Beam delay={i * 0.6} />
            </li>
          )}
          <motion.li
            initial={reduce ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.45, ease: "easeOut", delay: i * 0.12 }}
            className="group relative list-none overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-[0_1px_0_rgba(15,23,42,0.04)] transition-shadow duration-300 hover:shadow-[0_18px_40px_-20px_rgba(15,23,42,0.35)]"
          >
            <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[radial-gradient(circle,rgba(212,181,103,0.22),transparent_70%)] opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
            <div className="flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy text-brass-light shadow-[inset_0_0_0_1px_rgba(212,181,103,0.35)]">
                <s.icon aria-hidden size={22} />
              </span>
              <span className="tnum font-display text-4xl font-semibold text-line">0{i + 1}</span>
            </div>
            <h3 className="mt-4 text-lg font-semibold text-navy">
              {s.title} <span className="text-sm font-medium text-muted">· {s.who}</span>
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-muted">{s.text}</p>
          </motion.li>
        </Fragment>
      ))}
    </ol>
  );
}
