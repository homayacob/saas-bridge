"use client";

import { FavoriteButton } from "../favorites";
import { Download, Plus, Share2 } from "lucide-react";
import { useState } from "react";
import type { Kit } from "@/lib/types";
import { cn } from "../format";

function useShare(kit: Kit) {
  const [msg, setMsg] = useState<string | null>(null);
  const share = async () => {
    const url = `${window.location.origin}/kit/${kit.id}`;
    const title = `Satış Kiti · ${kit.product?.name ?? "Ürün"}`;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setMsg("Link kopyalandı");
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        setMsg("Link kopyalandı");
      } catch {
        setMsg(url);
      }
    }
    setTimeout(() => setMsg(null), 2200);
  };
  return { share, msg };
}

function PdfButton({ kit, className }: { kit: Kit; className?: string }) {
  const ready = kit.status !== "running";
  if (!ready)
    return (
      <span
        aria-disabled="true"
        className={cn("inline-flex min-h-11 cursor-not-allowed items-center gap-2 rounded-lg bg-brass/40 px-4 text-sm font-semibold text-white", className)}
      >
        <Download aria-hidden size={16} /> PDF hazırlanıyor
      </span>
    );
  return (
    <a
      href={`/api/kit/${kit.id}/pdf`}
      download
      className={cn("inline-flex min-h-11 items-center gap-2 rounded-lg bg-brass px-4 text-sm font-semibold text-white hover:bg-[#755d18]", className)}
    >
      <Download aria-hidden size={16} /> PDF indir
    </a>
  );
}

export function KitHeader({ kit }: { kit: Kit }) {
  const { share, msg } = useShare(kit);
  const thumb = kit.product?.images?.[0];
  return (
    <>
      <div className="sticky top-0 z-30 border-b border-line bg-page/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2.5 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload resets live run state */}
          <a href="/" className="flex items-center gap-2 font-display text-lg font-semibold text-navy" aria-label="Hoelia ana sayfa">
            <img src="/logo.jpg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            Hoelia
          </a>
          <span aria-hidden className="h-5 w-px bg-line" />
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img referrerPolicy="no-referrer" src={thumb} alt="" className="h-9 w-9 shrink-0 rounded-md border border-line bg-white object-contain" />
          ) : (
            <span className="h-9 w-9 shrink-0 rounded-md bg-mist" aria-hidden />
          )}
          <p className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{kit.product?.name ?? "Ürün taranıyor…"}</p>
          {kit.product && <FavoriteButton kit={{ id: kit.id, name: kit.product.name, image: kit.media.sceneUrl ?? kit.product.images[0], site: kit.product.site }} />}
          <div className="hidden items-center gap-2 sm:flex">
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload resets live run state */}
            <a href="/" className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 text-sm font-medium text-navy-2 hover:bg-mist">
              <Plus aria-hidden size={16} /> Yeni kit
            </a>
            <a href="/panel" className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-medium text-navy-2 hover:bg-mist">
              Panelim
            </a>
            <button
              type="button"
              onClick={share}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-navy hover:bg-mist"
            >
              <Share2 aria-hidden size={16} /> Paylaş
            </button>
            <PdfButton kit={kit} />
          </div>
        </div>
        {msg && (
          <p role="status" className="mx-auto max-w-6xl px-4 pb-2 text-right text-xs text-teal sm:px-6">
            {msg}
          </p>
        )}
      </div>
      {/* Mobile sticky bottom bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-4 py-2.5 backdrop-blur sm:hidden">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={share}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-line bg-white text-sm font-semibold text-navy"
          >
            <Share2 aria-hidden size={16} /> Paylaş
          </button>
          <PdfButton kit={kit} className="flex-1 justify-center" />
        </div>
      </div>
    </>
  );
}
