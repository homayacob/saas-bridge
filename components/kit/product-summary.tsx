"use client";

import { safeUrl } from "@/lib/extract";
import { Expand, ExternalLink, Star, X } from "lucide-react";
import { useRef } from "react";
import type { Kit } from "@/lib/types";
import { formatTL, timeAgo } from "../format";
import { Badge, Skeleton } from "../ui";
import { Gallery } from "./product-hero";

/** Compact product header: small photo (opens the gallery), name, our price, store, scrape time. */
export function ProductSummary({ kit }: { kit: Kit }) {
  const p = kit.product;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputSource = kit.sources[0];

  if (!p) {
    return (
      <section aria-label="Ürün" className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4">
        <Skeleton className="h-20 w-20 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-5 w-32" />
        </div>
      </section>
    );
  }

  const thumb = p.images[0];
  return (
    <section aria-labelledby="urun-title" className="rounded-2xl border border-line bg-white p-4 sm:p-5">
      <div className="flex items-start gap-4">
        <button
          type="button"
          onClick={() => dialogRef.current?.showModal()}
          disabled={!thumb}
          className="group relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-white sm:h-24 sm:w-24"
          aria-label={`${p.name} fotoğraflarını aç (${p.images.length})`}
        >
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img referrerPolicy="no-referrer" src={thumb} alt="" className="h-full w-full object-contain p-1.5" />
          ) : (
            <span className="block h-full w-full bg-mist" />
          )}
          {thumb && (
            <span className="absolute bottom-1 right-1 flex h-6 w-6 items-center justify-center rounded-md bg-navy/80 text-white">
              <Expand aria-hidden size={13} />
            </span>
          )}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass">
            {p.brand ?? p.site} · {p.site}
          </p>
          <h1 id="urun-title" className="mt-0.5 line-clamp-2 font-display text-xl font-semibold leading-snug text-navy sm:text-2xl">
            {p.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <p className="tnum font-display text-2xl font-semibold text-ink">
              {p.price != null ? formatTL(p.price) : "Fiyat okunamadı"}
            </p>
            {p.inStock != null && <Badge tone={p.inStock ? "teal" : "brick"}>{p.inStock ? "Stokta" : "Stokta yok"}</Badge>}
            {p.rating != null && (
              <Badge tone="neutral">
                <Star aria-hidden size={12} className="text-brass" /> {p.rating.toLocaleString("tr-TR")}
                {p.reviewCount ? ` · ${p.reviewCount.toLocaleString("tr-TR")}` : ""}
              </Badge>
            )}
          </div>
          <p className="mt-1.5 text-xs text-muted">
            Bizim fiyatımız ·{" "}
            <a href={safeUrl(p.url)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 underline decoration-line underline-offset-2 hover:text-navy-2">
              ürün sayfası <ExternalLink aria-hidden size={11} />
            </a>
            {inputSource?.fetchedAt ? ` · ${timeAgo(inputSource.fetchedAt)} canlı tarandı` : ""}
          </p>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={`${p.name} fotoğrafları`}
        className="m-auto w-[min(92vw,720px)] rounded-2xl border border-line bg-white p-0 backdrop:bg-navy/60"
        onClick={(e) => {
          if (e.target === dialogRef.current) dialogRef.current?.close();
        }}
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <p className="truncate text-sm font-semibold text-navy">Gerçek ürün fotoğrafları</p>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-navy hover:bg-mist"
            aria-label="Kapat"
          >
            <X aria-hidden size={20} />
          </button>
        </div>
        <div className="p-4">
          <Gallery images={p.images} name={p.name} />
        </div>
      </dialog>
    </section>
  );
}
