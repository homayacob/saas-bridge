"use client";

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useRef, useState, type ReactNode } from "react";

/**
 * Pointer tilt with spring physics (max `max` degrees). Off for reduced motion,
 * touch/coarse pointers, and while the pointer is pressed (so sliders inside stay usable).
 */
export function Tilt({ children, max = 6, className, perspective = 1200 }: { children: ReactNode; max?: number; className?: string; perspective?: number }) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState(false);
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rx = useSpring(useTransform(py, [-0.5, 0.5], [max, -max]), { stiffness: 160, damping: 20 });
  const ry = useSpring(useTransform(px, [-0.5, 0.5], [-max, max]), { stiffness: 160, damping: 20 });

  function onMove(e: React.PointerEvent) {
    if (reduce || pressed || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  }
  function reset() {
    px.set(0);
    py.set(0);
  }

  if (reduce) return <div className={className}>{children}</div>;
  return (
    <div style={{ perspective }} className={className}>
      <motion.div
        ref={ref}
        onPointerMove={onMove}
        onPointerLeave={reset}
        onPointerDown={() => {
          setPressed(true);
          reset();
        }}
        onPointerUp={() => setPressed(false)}
        style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
