"use client";

import Link from "next/link";
import { ArrowRight, Clock, LoaderCircle, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Kit, RunEvent } from "@/lib/types";
import { KitView } from "./kit-view";
import { Skeleton } from "./ui";

export interface Sample {
  id: string;
  name: string;
  image?: string;
  site: string;
}

function isProductUrl(s: string) {
  try {
    const u = new URL(s.trim());
    return (u.protocol === "https:" || u.protocol === "http:") && u.hostname.includes(".") && u.pathname.length > 1;
  } catch {
    return false;
  }
}

function RateLimitCard({ seconds, samples, onReset }: { seconds: number; samples: Sample[]; onReset: () => void }) {
  const [left, setLeft] = useState(seconds);
  useEffect(() => {
    const iv = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(iv);
  }, []);
  const mm = Math.floor(left / 60);
  const ss = String(left % 60).padStart(2, "0");
  return (
    <div role="status" className="mt-6 rounded-2xl border border-line bg-white p-5 text-left">
      <p className="flex items-center gap-2 font-semibold text-navy">
        <Clock aria-hidden size={18} /> Bu tarayıcıdan 10 dakikada 3 kit sınırına ulaştınız.
      </p>
      <p className="tnum mt-1 text-sm text-muted">
        {left > 0 ? `Yeni kit için kalan süre: ${mm}:${ss}` : "Şimdi yeniden deneyebilirsiniz."}
      </p>
      {left === 0 && (
        <button type="button" onClick={onReset} className="mt-3 min-h-11 rounded-lg bg-navy px-4 text-sm font-semibold text-white">
          Tekrar dene
        </button>
      )}
      {samples.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-medium text-ink">Bu arada örnek kitlere göz atın:</p>
          <ul className="mt-2 space-y-1 text-sm">
            {samples.slice(0, 4).map((s) => (
              <li key={s.id}>
                <a href={`/kit/${s.id}`} className="text-navy-2 underline underline-offset-2">
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function StartingView() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6" role="status" aria-live="polite">
      <p className="flex items-center gap-2 text-sm font-medium text-navy-2">
        <LoaderCircle aria-hidden size={16} className="animate-spin motion-reduce:animate-none" />
        Ürün sayfası canlı taranıyor…
      </p>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-10 w-4/5" />
          <Skeleton className="h-8 w-40" />
          <Skeleton className="mt-6 h-24 w-full" />
        </div>
      </div>
    </div>
  );
}

export function HomeClient({ samples, children }: { samples: Sample[]; children: ReactNode }) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [kit, setKit] = useState<Kit | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);

  async function start(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setStreamError(null);
    if (!isProductUrl(url)) {
      setError("Geçerli bir ürün linki girin (https://… ile başlayan ürün sayfası).");
      urlRef.current?.focus();
      return;
    }
    setRunning(true);
    setKit(null);
    try {
      const team = new URLSearchParams(window.location.search).get("team");
      const res = await fetch("/api/run", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(team ? { "x-team-token": team } : {}) },
        body: JSON.stringify({ url: url.trim(), name: name.trim() || undefined }),
      });
      if (res.status === 429) {
        const j = await res.json().catch(() => ({}));
        setLimit(Number(j.retryAfterSec) || 600);
        setRunning(false);
        return;
      }
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => ({}));
        setError(j.error || "Kit başlatılamadı. Lütfen linki kontrol edip tekrar deneyin.");
        setRunning(false);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let first = true;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let nl: number;
        while ((nl = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, nl).trim();
          buf = buf.slice(nl + 1);
          if (!line) continue;
          try {
            const ev = JSON.parse(line) as RunEvent;
            if (ev.type === "kit") {
              setKit(ev.kit);
              if (first) {
                first = false;
                window.history.replaceState(null, "", `/kit/${ev.kit.id}`);
                window.scrollTo({ top: 0 });
              }
            } else if (ev.type === "error") {
              setStreamError(ev.message);
            }
          } catch {
            /* partial line */
          }
        }
      }
    } catch {
      setStreamError("Bağlantı kesildi. Kit kaydedildiyse paylaşım linkinden açılabilir.");
    } finally {
      setRunning(false);
    }
  }

  if (kit) {
    return (
      <>
        {streamError && (
          <p role="alert" className="mx-auto mt-3 max-w-6xl rounded-lg border border-brick bg-brick/10 px-4 py-2 text-sm text-brick">
            {streamError}
          </p>
        )}
        <KitView kit={kit} live />
      </>
    );
  }
  if (running) return <StartingView />;

  return (
    <>
      <header className="border-b border-line bg-page">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="font-display text-xl font-semibold text-navy">
            Hazırız
          </Link>
          <a href="#nasil" className="inline-flex min-h-11 items-center text-sm font-medium text-navy-2 hover:underline">
            Nasıl çalışır
          </a>
        </div>
      </header>
      <section className="relative overflow-hidden border-b border-line bg-[radial-gradient(1200px_500px_at_50%_-10%,#e8edf7,transparent)]">
        <div className="mx-auto max-w-3xl px-4 pb-14 pt-12 text-center sm:px-6 sm:pb-20 sm:pt-20">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Kategori ekipleri için Satış Kiti</p>
          <h1 className="mt-3 font-display text-[2.1rem] font-semibold leading-[1.12] text-navy sm:text-5xl">
            Ürün linkini kaynaklı bir satış kararına çevirin.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Rakip fiyat ve stokları, müşteri yorumlarını canlı toplar; şeffaf bir fiyat önerisi, satışa hazır metin, görsel ve video hazırlar.
          </p>
          <form onSubmit={start} noValidate className="mx-auto mt-8 max-w-2xl text-left">
            <label htmlFor="url" className="text-sm font-semibold text-ink">
              Ürün sayfası linki
            </label>
            <input
              ref={urlRef}
              id="url"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://www.ornekmagaza.com/urun/…"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              aria-invalid={!!error}
              aria-describedby={error ? "url-error" : undefined}
              className="mt-1.5 h-13 w-full rounded-xl border border-line bg-white px-4 text-base text-ink shadow-sm placeholder:text-muted/70 focus:border-navy-2"
            />
            {error && (
              <p id="url-error" role="alert" className="mt-1.5 text-sm font-medium text-brick">
                {error}
              </p>
            )}
            <label htmlFor="name" className="mt-4 block text-sm font-semibold text-ink">
              Ürün adı <span className="font-normal text-muted">(isteğe bağlı, eşleşmeyi güçlendirir)</span>
            </label>
            <input
              id="name"
              type="text"
              placeholder="ör. JBL Flip 6"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-line bg-white px-4 text-base text-ink placeholder:text-muted/70 focus:border-navy-2"
            />
            <button
              type="submit"
              className="mt-5 inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-xl bg-brass px-6 text-base font-semibold text-white shadow-sm transition-colors duration-200 hover:bg-[#755d18] sm:w-auto"
            >
              Satış Kitini Oluştur <ArrowRight aria-hidden size={18} />
            </button>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
              <ShieldCheck aria-hidden size={16} className="text-teal" />
              Canlı veri · Her rakam kaynaklı · Kişisel veri yok
            </p>
          </form>
          {limit != null && <RateLimitCard seconds={limit} samples={samples} onReset={() => setLimit(null)} />}
        </div>
      </section>
      {children}
    </>
  );
}
