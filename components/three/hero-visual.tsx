"use client";

import dynamic from "next/dynamic";
import { useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

/** Static CSS stand-in: shown before the 3D bundle loads, without WebGL, or as first paint. */
function OrbFallback() {
  return (
    <div aria-hidden className="relative flex h-full w-full items-center justify-center">
      <div className="absolute h-[62%] max-h-72 aspect-square rounded-full border border-navy-2/30" />
      <div className="absolute h-[78%] max-h-96 aspect-square rotate-12 rounded-full border border-brass/30" />
      <div className="aspect-square h-[34%] max-h-40 rounded-full bg-[radial-gradient(circle_at_35%_30%,#f1dfa8,#c8a24a_45%,#8a6e1e_80%)] shadow-[0_20px_60px_-10px_rgba(138,110,30,0.45)]" />
    </div>
  );
}

const SignalScene = dynamic(() => import("./signal-scene"), { ssr: false, loading: () => <OrbFallback /> });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function HeroVisual({ className }: { className?: string }) {
  const reduce = useReducedMotion();
  const [ready, setReady] = useState<{ gl: boolean; compact: boolean } | null>(null);
  useEffect(() => {
    // decide on the client only: WebGL support and screen size
    const id = window.setTimeout(() => setReady({ gl: hasWebGL(), compact: window.innerWidth < 640 }), 0);
    return () => window.clearTimeout(id);
  }, []);
  return (
    <div
      className={className}
      role="img"
      aria-label="Trendyol, Hepsiburada, Amazon, Akakçe, MediaMarkt, Vatan, yorumlar ve soru-cevaplardan gelen sinyaller tek bir Satış Kiti’nde birleşiyor."
    >
      {ready?.gl ? <SignalScene compact={ready.compact} reduceMotion={!!reduce} /> : <OrbFallback />}
    </div>
  );
}
