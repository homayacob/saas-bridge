"use client";

import { safeUrl } from "@/lib/extract";
import { CircleCheck, Clock, ExternalLink, LoaderCircle, TriangleExclamationPoint } from "lucide-react";
import { Link as LinkIcon } from "lucide-react";
import type { Kit } from "@/lib/types";
import { clockTime } from "../format";
import { Badge, Section } from "../ui";

export function SourcesCard({ kit }: { kit: Kit }) {
  const ok = kit.sources.filter((s) => s.status === "ok").length;
  return (
    <Section
      id="kaynak"
      title="Kaynak izi"
      eyebrow={`${ok} canlı kaynak · her istekte yeniden taranır`}
      icon={<LinkIcon size={22} />}
    >
      {kit.sources.length === 0 ? (
        <p className="text-sm text-muted">Kaynaklar taranıyor…</p>
      ) : (
        <ul className="divide-y divide-line">
          {kit.sources.map((s) => (
            <li key={s.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 py-3">
              <span className="tnum mt-0.5 rounded-md bg-navy px-1.5 py-0.5 text-xs font-semibold text-white">{s.id}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink">
                  {s.site} <span className="font-normal text-muted">· {s.purpose}</span>
                </p>
                <a
                  href={safeUrl(s.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex max-w-full items-center gap-1 break-all text-xs text-navy-2 underline underline-offset-2"
                >
                  {s.url}
                  <ExternalLink aria-hidden size={12} className="shrink-0" />
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                {s.status === "ok" && (
                  <Badge tone="teal">
                    <CircleCheck aria-hidden size={12} /> Tamam
                  </Badge>
                )}
                {s.status === "failed" && (
                  <Badge tone="brick" className="border-brick">
                    <TriangleExclamationPoint aria-hidden size={12} /> Yanıt vermedi{s.error ? ` · ${s.error}` : ""}
                  </Badge>
                )}
                {s.status === "pending" && (
                  <Badge tone="neutral">
                    <LoaderCircle aria-hidden size={12} className="animate-spin motion-reduce:animate-none" /> Taranıyor
                  </Badge>
                )}
                {s.fetchedAt && (
                  <span className="tnum inline-flex items-center gap-1">
                    <Clock aria-hidden size={12} /> {clockTime(s.fetchedAt)}
                    {s.ms ? ` · ${(s.ms / 1000).toFixed(1)} sn` : ""}
                  </span>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-muted">
        Yorum sahiplerinin adı ve profili alınmaz, saklanmaz (KVKK). Fiyat, stok ve yorumlar Scrape.do ile istek anında canlı çekilir.
      </p>
    </Section>
  );
}
