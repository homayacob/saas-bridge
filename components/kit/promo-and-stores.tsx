"use client";

import { safeUrl } from "@/lib/extract";
import { Clapperboard, ExternalLink, Store } from "lucide-react";
import type { Kit } from "@/lib/types";
import { Section } from "../ui";

/* Product promo videos (fal) matched by the case's product links, and store links where the product is sold. */
const PROMO: { match: RegExp; src: string }[] = [
  { match: /airpods-pro-2-nesil/, src: "/videos/01.mp4" },
  { match: /premium-airfryer-xxl/, src: "/videos/02.mp4" },
  { match: /lego-classic-yaratici-yapim-kutusu-10698|lego.*10698/, src: "/videos/04.mp4" },
  { match: /B07W5JKHFZ|mx-master/i, src: "/videos/05.mp4" },
  { match: /minio-turk-kahmaksorgul|okka-minio/i, src: "/videos/06.mp4" },
  { match: /atomik-aliskanliklar/, src: "/videos/10.mp4" },
  { match: /robot-vacuum-s10t/, src: "/videos/11.mp4" },
  { match: /yoga-mati-5-mm/, src: "/videos/12.mp4" },
  { match: /B09DGPF71X|oral-b-pro3/i, src: "/videos/13.mp4" },
  { match: /jbl-flip6|jbl-flip-6/i, src: "/videos/15.mp4" },
];

export function promoFor(kit: Kit): string | undefined {
  const hay = `${kit.inputUrl} ${kit.product?.name ?? ""}`.toLowerCase();
  return PROMO.find((p) => p.match.test(hay))?.src;
}

export function PromoVideoCard({ kit }: { kit: Kit }) {
  const src = promoFor(kit);
  if (!src || !kit.product) return null;
  return (
    <Section id="tanitim" title="Tanıtım videosu" eyebrow="fal ile üretildi · gerçek ürün görselinden" icon={<Clapperboard size={22} />}>
      <video src={src} controls playsInline preload="metadata" className="mx-auto max-h-[70vh] w-full rounded-xl bg-navy" aria-label={`${kit.product.name} tanıtım videosu`} />
      <p className="mt-2 text-sm text-muted">Mağaza sayfası, pazaryeri ilanı ve sosyal medya için hazır. İndirmek için videonun menüsünü kullanın.</p>
    </Section>
  );
}

const STORES: { name: string; url: (q: string) => string }[] = [
  { name: "Trendyol", url: (q) => `https://www.trendyol.com/sr?q=${q}` },
  { name: "Hepsiburada", url: (q) => `https://www.hepsiburada.com/ara?q=${q}` },
  { name: "MediaMarkt", url: (q) => `https://www.mediamarkt.com.tr/tr/search.html?query=${q}` },
  { name: "Amazon TR", url: (q) => `https://www.amazon.com.tr/s?k=${q}` },
  { name: "n11", url: (q) => `https://www.n11.com/arama?q=${q}` },
  { name: "Vatan", url: (q) => `https://www.vatanbilgisayar.com/arama/${q}/` },
  { name: "Teknosa", url: (q) => `https://www.teknosa.com/arama/?s=${q}` },
  { name: "Akakçe", url: (q) => `https://www.akakce.com/arama/?q=${q}` },
];

export function StoreLinksCard({ kit }: { kit: Kit }) {
  const p = kit.product;
  if (!p) return null;
  const q = encodeURIComponent(p.searchQuery || p.name);
  const seen = new Map<string, { site: string; url: string; price: number; inStock: boolean }>();
  for (const o of kit.offers) if (!seen.has(o.site)) seen.set(o.site, { site: o.site, url: o.sourceUrl, price: o.price, inStock: o.inStock });
  return (
    <Section id="magazalar" title="Bu ürün hangi mağazalarda?" eyebrow="Doğrudan mağaza bağlantıları" icon={<Store size={22} />}>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <li>
          <a href={safeUrl(p.url)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-navy bg-navy px-4 text-sm font-semibold text-white">
            {p.site} · bizim sayfa <ExternalLink size={14} aria-hidden />
          </a>
        </li>
        {STORES.filter((s) => !p.site.toLowerCase().includes(s.name.toLowerCase().split(" ")[0])).map((s) => {
          const off = [...seen.values()].find((o) => o.site.toLowerCase().includes(s.name.toLowerCase().split(" ")[0]));
          return (
            <li key={s.name}>
              <a href={s.url(q)} target="_blank" rel="noreferrer" className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-line bg-white px-4 text-sm font-medium text-navy hover:bg-page">
                <span>
                  {s.name}
                  {off && <span className="ml-1 text-xs text-muted">· {Math.round(off.price).toLocaleString("tr-TR")} TL{off.inStock ? "" : " (stokta yok)"}</span>}
                </span>
                <ExternalLink size={14} aria-hidden />
              </a>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-xs text-muted">Bağlantılar her mağazada bu ürünü arar; fiyatlar bu kitin canlı taramasından.</p>
    </Section>
  );
}
