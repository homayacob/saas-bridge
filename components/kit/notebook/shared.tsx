"use client";

import { motion, useReducedMotion } from "motion/react";
import { Check, LoaderCircle, TriangleExclamationPoint } from "lucide-react";
import type { ReactNode } from "react";
import type { Caption, NodeState } from "@/lib/types";
import { cn } from "../../format";

export const STATE_TEXT: Record<NodeState, string> = { done: "tamamlandı", running: "çalışıyor", failed: "başarısız", idle: "bekliyor" };

export function StateIcon({ state }: { state: NodeState }) {
  if (state === "done") return <Check aria-hidden size={14} className="text-teal" />;
  if (state === "running") return <LoaderCircle aria-hidden size={14} className="animate-spin text-navy-2 motion-reduce:animate-none" />;
  if (state === "failed") return <TriangleExclamationPoint aria-hidden size={14} className="text-brick" />;
  return <span aria-hidden className="block h-2 w-2 rounded-full bg-line" />;
}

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
  return "WEBVTT\n\n" + captions.map((c, i) => `${i + 1}\n${vttTime(c.start)} --> ${vttTime(c.end)}\n${c.text}\n`).join("\n");
}

export function Ring({ progress }: { progress: number }) {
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

/**
 * Connector between notebook cells (inspired by the Magic UI animated beam).
 * dir="auto": vertical on small screens, horizontal from lg (side-by-side cells).
 * dir="down": always vertical (between rows).
 */
export function Beam({ filled, dir = "auto" }: { filled: boolean; dir?: "auto" | "down" }) {
  const reduce = useReducedMotion();
  const vertical = (
    <div className="relative h-10 w-1.5 overflow-hidden rounded-full bg-line">
      <motion.div
        className="absolute inset-x-0 top-0 bg-navy-2"
        initial={false}
        animate={{ height: filled ? "100%" : "0%" }}
        transition={{ duration: reduce ? 0 : 0.45, ease: "easeOut" }}
      />
      {filled && !reduce && (
        <motion.span
          className="absolute inset-x-0 h-4 rounded-full bg-gradient-to-b from-transparent via-brass-light to-transparent"
          initial={{ top: "-40%" }}
          animate={{ top: "110%" }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
      )}
    </div>
  );
  return (
    <div aria-hidden className={cn("flex shrink-0 items-center justify-center", dir === "auto" ? "py-1 lg:px-1 lg:py-0" : "py-1")}>
      {dir === "down" ? (
        <div className="flex flex-col items-center">
          {vertical}
          <span className={cn("-mt-0.5 block h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent", filled ? "border-t-navy-2" : "border-t-line")} />
        </div>
      ) : (
        <>
          <div className="flex flex-col items-center lg:hidden">
            {vertical}
            <span className={cn("-mt-0.5 block h-0 w-0 border-x-[6px] border-t-[7px] border-x-transparent", filled ? "border-t-navy-2" : "border-t-line")} />
          </div>
          <div className="hidden items-center lg:flex">
            <div className="relative h-1.5 w-10 overflow-hidden rounded-full bg-line">
              <motion.div
                className="absolute inset-y-0 left-0 bg-navy-2"
                initial={false}
                animate={{ width: filled ? "100%" : "0%" }}
                transition={{ duration: reduce ? 0 : 0.45, ease: "easeOut" }}
              />
              {filled && !reduce && (
                <motion.span
                  className="absolute inset-y-0 w-4 rounded-full bg-gradient-to-r from-transparent via-brass-light to-transparent"
                  initial={{ left: "-40%" }}
                  animate={{ left: "110%" }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
                />
              )}
            </div>
            <span className={cn("-ml-0.5 block h-0 w-0 border-y-[6px] border-l-[7px] border-y-transparent", filled ? "border-l-navy-2" : "border-l-line")} />
          </div>
        </>
      )}
    </div>
  );
}

/** One notebook cell: numbered, with input/output ports (node-graph feel on desktop). */
export function Cell({
  n,
  title,
  who,
  icon,
  state,
  children,
  className,
  hint,
}: {
  n: number;
  title: string;
  who: string;
  icon: ReactNode;
  state: NodeState;
  children: ReactNode;
  className?: string;
  hint?: string;
}) {
  return (
    <article
      className={cn(
        "relative w-full min-w-0 rounded-2xl border bg-white p-4 shadow-[0_1px_0_rgba(15,23,42,0.04),0_8px_24px_-18px_rgba(15,23,42,0.35)] transition-colors duration-300 sm:p-5",
        state === "done" ? "border-navy-2/35" : state === "running" ? "border-navy-2" : state === "failed" ? "border-brick" : "border-line",
        className,
      )}
      aria-label={`Hücre ${n}: ${title} — ${STATE_TEXT[state]}`}
    >
      {/* ports (decorative) */}
      <span aria-hidden className="absolute -top-[7px] left-1/2 hidden h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white bg-navy-2 shadow sm:block lg:hidden" />
      <span aria-hidden className="absolute -left-[7px] top-9 hidden h-3 w-3 rounded-full border-2 border-white bg-navy-2 shadow lg:block" />
      <span aria-hidden className={cn("absolute -right-[7px] top-9 hidden h-3 w-3 rounded-full border-2 border-white shadow lg:block", state === "done" ? "bg-brass" : "bg-line")} />
      <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="tnum flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy font-mono text-xs font-semibold text-brass-light" aria-hidden>
            {String(n).padStart(2, "0")}
          </span>
          <h3 className="flex min-w-0 items-center gap-1.5 font-display text-lg font-semibold text-navy">
            <span aria-hidden className="text-navy-2">{icon}</span>
            <span className="truncate">{title}</span>
          </h3>
        </div>
        <span className="flex items-center gap-1.5 rounded-full border border-line bg-mist px-2.5 py-1 text-[11px] font-medium text-muted">
          <StateIcon state={state} />
          {who}
          <span className="sr-only">· {STATE_TEXT[state]}</span>
        </span>
      </header>
      {hint && <p className="-mt-1 mb-3 text-xs text-muted">{hint}</p>}
      {children}
    </article>
  );
}
