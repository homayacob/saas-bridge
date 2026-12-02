"use client";

import Link from "next/link";
import { ArrowRight, Clock, Link2, LoaderCircle, ShieldCheck, UserCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { HeroVisual } from "./three/hero-visual";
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

const EXAMPLES = [
  { label: "JBL Flip 6", site: "Vatan", url: "https://www.vatanbilgisayar.com/jbl-flip6-bluetooth-hoparlor-siyah.html" },
  { label: "Philips Airfryer XXL", site: "Trendyol", url: "https://www.trendyol.com/philips/premium-airfryer-xxl-rapid-air-teknolojisi-7-2-lt-1-4-kg-fat-removal-teknolojisi-hd9650-90-p-14262809" },
  { label: "La Roche-Posay SPF50+", site: "Trendyol", url: "https://www.trendyol.com/la-roche-posay/anthelios-uvmune-400-invisible-fluid-tum-cilt-tipleri-icin-yuksek-koruma-spf50-yuz-gunes-kremi-50ml-p-5770567" },
  { label: "Sony DualSense", site: "MediaMarkt", url: "https://www.mediamarkt.com.tr/tr/product/_sony-playstation-5-dualsense-controller-ios-kablolu-ve-kablosuz-oyun-kolu-beyaz-153347180.html" },
];

const STEPS = [
  { title: "Ürün linkini yapıştırın", text: "Pazaryeri, marka sitesi ya da mağaza sayfası." },
  { title: "Ajan ~1 dakikada tarar", text: "Rakip fiyat ve stokları, müşteri sesini ve haberleri canlı toplar." },
  { title: "Kanıtlı kit hazır", text: "Fiyat önerisi, metin, görsel ve video — paylaşın ya da PDF indirin." },
];

function StepsStrip() {
  return (
    <ol aria-label="Nasıl çalışır" className="mx-auto mt-5 grid max-w-2xl gap-2 text-left sm:grid-cols-3 lg:mx-0">
      {STEPS.map((st, i) => (
        <li key={st.title} className="flex items-start gap-3 rounded-xl border border-line bg-white/80 p-3 backdrop-blur">
          <span aria-hidden className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">
            {i + 1}
          </span>
          <span>
            <span className="block text-sm font-semibold text-navy">{st.title}</span>
            <span className="block text-[13px] leading-snug text-muted">{st.text}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}

function TrustStrip() {
  const items = [
    { icon: Link2, title: "Her rakam kaynaklı", text: "Her fiyat ve yorum, alındığı sayfaya ve saate bağlanır." },
    { icon: ShieldCheck, title: "Kişisel veri yok", text: "Yorumcu adı ve profili hiç toplanmaz (KVKK)." },
    { icon: UserCheck, title: "İnsan onaylı fiyat", text: "Motor öneri verir; fiyatı ekibiniz onaylar." },
  ];
  return (
    <div className="border-t border-line/70 bg-white/60 backdrop-blur">
      <ul className="mx-auto grid max-w-6xl gap-3 px-4 py-5 sm:grid-cols-3 sm:px-6">
        {items.map((it) => (
          <li key={it.title} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-navy text-brass-light">
              <it.icon aria-hidden size={17} />
            </span>
            <span>
              <span className="block text-sm font-semibold text-navy">{it.title}</span>
              <span className="block text-[13px] leading-snug text-muted">{it.text}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HomeClient({ samples, children, user }: { samples: Sample[]; children: ReactNode; user?: { username: string } | null }) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [showName, setShowName] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [kit, setKit] = useState<Kit | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [streamError, setStreamError] = useState<string | null>(null);
  const urlRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();

  async function start(e: React.FormEvent) {
    e.preventDefault();
    await run(url, name);
  }

  async function run(target: string, targetName: string) {
    setError(null);
    setStreamError(null);
    if (!isProductUrl(target)) {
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
        body: JSON.stringify({ url: target.trim(), name: targetName.trim() || undefined }),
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
      <header className="sticky top-0 z-30 border-b border-line/70 bg-page/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-navy">
            <img src="/logo.jpg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            Hoelia
          </Link>
          <nav aria-label="Üst menü" className="flex items-center gap-1 sm:gap-4">
            <a href="#icerik" className="hidden min-h-11 items-center px-2 text-sm font-medium text-navy-2 hover:underline sm:inline-flex">
              Kitin içinde
            </a>
            <a href="#nasil" className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-navy-2 hover:underline">
              Nasıl çalışır
            </a>
            <a href="/yardim" className="text-sm font-medium text-navy-2 hover:underline">Yardım</a>
            <Link
              href={user ? "/panel" : "/giris"}
              className="inline-flex min-h-11 items-center rounded-lg border border-navy-2/20 px-3 text-sm font-semibold text-navy-2 hover:bg-mist"
            >
              {user ? "Panelim" : "Giriş"}
            </Link>
          </nav>
        </div>
      </header>
      <section className="hero-surface relative overflow-hidden border-b border-line">
        <div className="mx-auto grid max-w-6xl items-center gap-2 px-4 pb-14 pt-4 sm:px-6 sm:pb-20 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pt-14">
          <HeroVisual className="relative order-first h-[150px] w-full sm:h-[300px] lg:order-last lg:h-[540px]" />
          <div className="relative text-center lg:text-left">
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="inline-flex items-center gap-2 rounded-full border border-brass/30 bg-white/70 px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-brass"
            >
              <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-teal" /> Kategori ekipleri için Satış Kiti
            </motion.p>
            <motion.h1
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.05 }}
              className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.12] text-navy sm:mt-4 sm:text-5xl lg:text-[3.4rem]"
            >
              Ürün linkini <span className="text-gold-gradient">kaynaklı bir satış kararına</span> çevirin.
            </motion.h1>
            <motion.p
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.1 }}
              className="mx-auto mt-4 hidden max-w-xl text-base leading-relaxed text-muted sm:block sm:text-lg lg:mx-0"
            >
              Rakip fiyat ve stokları, müşteri yorumlarını canlı toplar; şeffaf bir fiyat önerisi, satışa hazır metin, görsel ve video hazırlar.
            </motion.p>
            <motion.form
              onSubmit={start}
              noValidate
              initial={reduce ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: "easeOut", delay: 0.15 }}
              className="mx-auto mt-5 max-w-2xl rounded-2xl border border-line bg-white/90 p-4 text-left shadow-[0_24px_60px_-30px_rgba(15,23,42,0.35)] backdrop-blur sm:mt-7 sm:p-5 lg:mx-0"
            >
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
                className="mt-1.5 h-13 w-full rounded-xl border border-line bg-white px-4 text-base text-ink shadow-sm transition-shadow placeholder:text-muted/70 focus:border-navy-2 focus:shadow-[0_0_0_4px_rgba(30,58,138,0.12)]"
              />
              {error && (
                <p id="url-error" role="alert" className="mt-1.5 text-sm font-medium text-brick">
                  {error}
                </p>
              )}
              {showName ? (
                <>
                  <label htmlFor="name" className="mt-4 block text-sm font-semibold text-ink">
                    Ürün adı <span className="font-normal text-muted">(isteğe bağlı, eşleşmeyi güçlendirir)</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    placeholder="ör. JBL Flip 6"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoFocus
                    className="mt-1.5 h-12 w-full rounded-xl border border-line bg-white px-4 text-base text-ink transition-shadow placeholder:text-muted/70 focus:border-navy-2 focus:shadow-[0_0_0_4px_rgba(30,58,138,0.12)]"
                  />
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowName(true)}
                  className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-navy-2 underline-offset-2 hover:underline"
                >
                  + Ürün adı ekle (isteğe bağlı)
                </button>
              )}
              <div className="mt-6 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="flex items-start gap-2 text-sm text-muted">
                  <ShieldCheck aria-hidden size={16} className="mt-0.5 shrink-0 text-teal" />
                  <span>Canlı veri · Her rakam kaynaklı · Kişisel veri yok</span>
                </p>
                <motion.button
                  type="submit"
                  whileHover={reduce ? undefined : { y: -1 }}
                  whileTap={reduce ? undefined : { scale: 0.98 }}
                  className="group inline-flex h-12 w-full shrink-0 items-center justify-center gap-3 rounded-full bg-navy pl-6 pr-2 text-base font-semibold text-white shadow-[0_10px_24px_-14px_rgba(15,23,42,0.7)] transition hover:bg-navy-2 sm:w-auto"
                >
                  Satış Kitini Oluştur
                  <span aria-hidden className="flex h-8 w-8 items-center justify-center rounded-full bg-brass-light text-navy transition-transform group-hover:translate-x-0.5">
                    <ArrowRight size={16} />
                  </span>
                </motion.button>
              </div>
            </motion.form>
            <div className="mx-auto mt-4 max-w-2xl text-left lg:mx-0">
              <p className="text-sm font-semibold text-ink">Örnek ürünle deneyin</p>
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Örnek ürünler">
                {EXAMPLES.map((ex) => (
                  <li key={ex.url}>
                    <button
                      type="button"
                      onClick={() => {
                        setUrl(ex.url);
                        void run(ex.url, "");
                      }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-white px-3.5 text-sm text-navy transition-colors hover:border-navy-2 hover:bg-mist"
                    >
                      <span className="font-semibold">{ex.label}</span>
                      <span className="text-muted">· {ex.site}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
            <StepsStrip />
            {limit != null && <RateLimitCard seconds={limit} samples={samples} onReset={() => setLimit(null)} />}
          </div>
        </div>
        <TrustStrip />
      </section>
      {children}
    </>
  );
}
