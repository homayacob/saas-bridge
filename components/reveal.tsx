"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

/** Calm fade-up reveal; instant under reduced motion. Same initial state on server and client (no hydration mismatch). */
export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={reduce ? { duration: 0 } : { duration: 0.35, ease: "easeOut", delay }}
    >
      {children}
    </motion.div>
  );
}
