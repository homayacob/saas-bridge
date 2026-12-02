"use client";

import { Newspaper, Scale, Star, ThumbsUp } from "lucide-react";
import { useMemo, type ReactNode } from "react";
import { computePricing, DEFAULTS } from "@/lib/pricing";
import type { Kit } from "@/lib/types";
import { formatPct, formatTL } from "../../format";
import { Skeleton, SourceChips } from "../../ui";

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <li className="rounded-xl border border-line bg-page/60 p-3">
      <p className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-brass">
        <span aria-hidden>{icon}</span>
        {label}
      </p>
      <div className="text-[15px] leading-snug text-ink">{children}</div>
    </li>
  );
}

/** Cell 2 — the facts the story is allowed to use, each with its source. */
export function EvidenceBody({ kit }: { kit: Kit }) {
  const p = kit.product;
  const sourceIds = useMemo(() => Object.fromEntries(kit.sources.map((s) => [s.url, s.id])), [kit.sources]);
  const r = useMemo(
    () => (p && p.price ? computePricing({ ...DEFAULTS, p0: p.price, offers: kit.offers, advantages: p.advantages }) : null),
    [p, kit.offers],
  );
  if (!p) return <Skeleton className="h-40 w-full" />;
  const praise = kit.voice?.praise?.slice(0, 2) ?? [];
  const offerSources = [...new Set(kit.offers.map((o) => o.sourceUrl))].slice(0, 3);
  const news = kit.news;
  const running = kit.status === "running";

  return (
    <ul className="space-y-2.5">
      <Row icon={<Star size={13} />} label="Güven · puan ve yorum">
        {p.rating || p.reviewCount ? (
          <>
            {p.rating ? <span className="tnum font-semibold">{p.rating.toLocaleString("tr-TR")} / 5</span> : null}
            {p.reviewCount ? <span className="tnum text-muted"> · {p.reviewCount.toLocaleString("tr-TR")} değerlendirme</span> : null}
            {p.warranty ? <span className="text-muted"> · Garanti: {p.warranty}</span> : null}
          </>
        ) : (
          <span className="text-muted">Sayfada puan bilgisi yok{p.warranty ? ` · Garanti: ${p.warranty}` : ""}.</span>
        )}
        <SourceChips urls={[p.url]} sourceIds={sourceIds} />
      </Row>

      <Row icon={<ThumbsUp size={13} />} label="Duygu · müşterilerin övdüğü">
        {praise.length ? (
          <ul className="space-y-1.5">
            {praise.map((x, i) => (
              <li key={i}>
                “{x.text}”
                <SourceChips urls={x.sources} sourceIds={sourceIds} />
              </li>
            ))}
          </ul>
        ) : running && !kit.voice ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <span className="text-muted">Yorumlarda öne çıkan bir övgü bulunamadı.</span>
        )}
      </Row>

      <Row icon={<Scale size={13} />} label="Mantık · fiyat konumu">
        {r?.stats ? (
          <>
            Bizim fiyat <span className="tnum font-semibold">{formatTL(p.price)}</span>; stoktaki rakiplerin medyanı{" "}
            <span className="tnum font-semibold">{formatTL(r.stats.p50)}</span>
            {r.PI != null && (
              <span className="tnum text-muted">
                {" "}
                ({formatPct(r.PI)} {r.PI >= 0 ? "üstünde" : "altında"})
              </span>
            )}
            . En ucuz stoktaki: <span className="tnum font-semibold">{formatTL(r.ref)}</span>
            {r.refOffer ? ` (${r.refOffer.site})` : ""}.
            <SourceChips urls={offerSources} sourceIds={sourceIds} />
          </>
        ) : running && kit.offers.length === 0 ? (
          <Skeleton className="h-10 w-full" />
        ) : (
          <span className="text-muted">Stokta yüksek güvenle eşleşen rakip yok; fiyat konumu hesaplanamadı.</span>
        )}
        {p.keyFeatures.length > 0 && (
          <p className="mt-1.5 text-sm text-muted">Doğrulanmış özellikler: {p.keyFeatures.slice(0, 4).join(" · ")}</p>
        )}
      </Row>

      {(news || running) && (
        <Row icon={<Newspaper size={13} />} label="Bağlam · haberler">
          {news ? (
            <>
              {news.takeaway}
              <SourceChips urls={news.items.map((n) => n.url).slice(0, 3)} sourceIds={sourceIds} />
            </>
          ) : (
            <Skeleton className="h-8 w-full" />
          )}
        </Row>
      )}
    </ul>
  );
}
