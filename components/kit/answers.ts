// Plain-language answers to the case's three questions, computed from a kit (pure).
import { computePricing, DEFAULTS, type PricingResult } from "@/lib/pricing";
import type { Kit } from "@/lib/types";
import { formatPct, formatTL } from "../format";

export interface Answer {
  ready: boolean;
  headline: string; // short, bold
  detail: string; // one sentence
}

export function pricingFor(kit: Kit): PricingResult | null {
  const p = kit.product;
  if (!p) return null;
  return computePricing({ ...DEFAULTS, advantages: p.advantages, p0: p.price ?? 0, offers: kit.offers });
}

export function marketAnswer(kit: Kit): Answer {
  const p = kit.product;
  const running = kit.status === "running";
  if (!p) return { ready: false, headline: "", detail: "" };
  const r = pricingFor(kit);
  if (!r?.stats) {
    if (running && !["content", "video"].includes(kit.phase)) return { ready: false, headline: "", detail: "" };
    const low = kit.offers.filter((o) => o.inStock).map((o) => o.price + (o.shipping || 0)).sort((a, b) => a - b);
    if (low.length) {
      return {
        ready: true,
        headline: `${low.length} teklif bulundu · ${formatTL(low[0])}–${formatTL(low[low.length - 1])}`,
        detail: "Aynı varyant doğrulanamadığı için düşük güvenli; fiyat önerisine katılmadı. Teklifler Pazar sekmesinde.",
      };
    }
    return { ready: true, headline: "Rakip fiyatı bulunamadı", detail: "Taranan kaynaklarda aynı ürünü stokta satan bir satıcı bulunamadı." };
  }
  const n = r.S.length;
  if (p.price == null) {
    return {
      ready: true,
      headline: `Stoktaki en ucuz: ${formatTL(r.stats.min)}`,
      detail: `${n} stoklu satıcı · medyan ${formatTL(r.stats.p50)} · mağaza fiyatınız okunamadı.`,
    };
  }
  const rank = r.S.filter((x) => x < p.price!).length + 1;
  const pos = r.PI != null ? `medyanın ${formatPct(r.PI)} ${r.PI >= 0 ? "üstünde" : "altında"}` : "";
  const rec = r.final != null ? `Önerilen: ${formatTL(r.final)} (insan onayıyla)` : r.notCompetitive ? "Mevcut maliyetle rekabetçi değil" : "";
  return {
    ready: true,
    headline: rec || `Stoktaki ${n} satıcı arasında ${rank}. sırada`,
    detail: [`Stoktaki ${n} satıcı arasında ${rank}. sıradasınız`, pos].filter(Boolean).join(" · ") + ".",
  };
}

export function voiceAnswer(kit: Kit): Answer {
  const v = kit.voice;
  if (!v) return { ready: false, headline: "", detail: "" };
  if (!v.sampleSize || (!v.praise.length && !v.complaints.length)) {
    return { ready: true, headline: "Yorum bulunamadı", detail: "Taranan sayfalarda analiz edilecek yorum ya da soru-cevap yoktu." };
  }
  const like = v.praise[0]?.text;
  const dislike = v.complaints[0]?.text ?? v.giveUp[0]?.text;
  return {
    ready: true,
    headline: like ? `Önemsiyor: ${like}` : "Övgü bulunamadı",
    detail: dislike ? `Vazgeçiren: ${dislike}` : `${v.sampleSize} yorum/soru incelendi; belirgin bir şikâyet yok.`,
  };
}

export function contentAnswer(kit: Kit): Answer {
  const c = kit.copy;
  const m = kit.media;
  if (!c) return { ready: false, headline: "", detail: "" };
  const images = m.beats?.filter((b) => b.state === "done" && b.imageUrl).length ?? (m.sceneUrl ? 1 : 0);
  const video = m.video?.url ? "video hazır" : m.video && m.video.status !== "FAILED" ? "video işleniyor" : m.nodes.video === "failed" ? "video üretilemedi" : "video bekliyor";
  return {
    ready: true,
    headline: `“${c.title}”`,
    detail: `Yeni başlık, açıklama ve SSS cevabı hazır · ${images} görsel · ${video}.`,
  };
}
