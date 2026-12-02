"use client";

import { safeUrl } from "@/lib/extract";
import { motion, useReducedMotion } from "motion/react";
import { BadgeCheck, Info, Scale, SlidersHorizontal, TriangleExclamationPoint } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ADVANTAGE_KEYS,
  ADVANTAGE_LABELS,
  CONF,
  DEFAULTS,
  DEFAULT_WEIGHTS,
  computePricing,
  effective,
  type Advantages,
  type AdvantageKey,
} from "@/lib/pricing";
import { loadPanel, type PanelSettings } from "@/lib/panel-settings";
import type { Kit, KitOffer } from "@/lib/types";
import { cn, formatPct, formatTL } from "../format";
import { NumberTicker } from "../number-ticker";
import { Badge, Section, Skeleton } from "../ui";

const MATCH_LABEL: Record<string, string> = { gtin: "Barkod eşleşmesi", model: "Model eşleşmesi", name: "Yalnızca isim" };

function RangeBar({
  stats,
  p0,
  rec,
}: {
  stats: { min: number; p25: number; p50: number; p75: number; max: number };
  p0: number;
  rec: number | null;
}) {
  const reduce = useReducedMotion();
  const lo = Math.min(stats.min, p0, rec ?? Infinity);
  const hi = Math.max(stats.max, p0, rec ?? -Infinity);
  const span = hi - lo || 1;
  const pos = (v: number) => `${((v - lo) / span) * 100}%`;
  const ticks: [string, number][] = [
    ["Min", stats.min],
    ["P25", stats.p25],
    ["Medyan", stats.p50],
    ["P75", stats.p75],
    ["Maks", stats.max],
  ];
  return (
    <figure className="mt-6" aria-label="Stoktaki rakip fiyat aralığı">
      <div className="relative mx-2 h-16">
        <div className="absolute inset-x-0 top-7 h-2 rounded-full bg-white/15" />
        <div
          className="absolute top-7 h-2 rounded-full bg-white/35"
          style={{ left: pos(stats.p25), width: `calc(${pos(stats.p75)} - ${pos(stats.p25)})` }}
        />
        {ticks.map(([label, v]) => (
          <div key={label} className="absolute top-5 -translate-x-1/2" style={{ left: pos(v) }}>
            <div className="mx-auto h-6 w-px bg-white/50" />
          </div>
        ))}
        <motion.div
          className="absolute top-0 -translate-x-1/2"
          initial={reduce ? false : { left: "0%" }}
          animate={{ left: pos(p0) }}
          transition={{ type: "spring", stiffness: 110, damping: 15 }}
        >
          <span className="block whitespace-nowrap rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-navy">Biz</span>
          <span className="mx-auto mt-0.5 block h-7 w-0.5 bg-white" />
        </motion.div>
        {rec != null && (
          <motion.div
            className="absolute top-7 -translate-x-1/2"
            initial={reduce ? false : { left: "0%" }}
            animate={{ left: pos(rec) }}
            transition={{ type: "spring", stiffness: 110, damping: 15, delay: 0.15 }}
          >
            <span className="mx-auto block h-7 w-0.5 bg-brass-light" />
            <span className="block whitespace-nowrap rounded bg-brass-light px-1.5 py-0.5 text-[10px] font-semibold text-navy">Öneri</span>
          </motion.div>
        )}
      </div>
      <figcaption className="mt-8 grid grid-cols-5 gap-1 text-center text-[11px] text-white/80">
        {ticks.map(([label, v]) => (
          <span key={label}>
            <span className="block font-semibold text-white/90">{label}</span>
            <span className="tnum">{formatTL(v)}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

function StockBadge({ inStock, dark }: { inStock: boolean; dark?: boolean }) {
  return inStock ? (
    <Badge tone="teal" className={dark ? "border-teal/40 bg-teal/25 text-white" : ""}>Stokta</Badge>
  ) : (
    <Badge tone="brick" className={dark ? "border-brick/50 bg-brick/30 text-white" : ""}>Stokta yok</Badge>
  );
}

function OffersList({ offers }: { offers: KitOffer[] }) {
  const [showAll, setShowAll] = useState(false);
  const all = [...offers].sort((a, b) => effective(a) - effective(b));
  const best = all.filter((o) => o.inStock && CONF[o.match] >= 0.8).slice(0, 5);
  const sorted = showAll || !best.length ? all : best;
  if (!all.length) return <p className="text-sm text-white/80">Rakip teklif bulunamadı.</p>;
  const hidden = all.length - sorted.length;
  return (
    <>
      <p className="mb-2 text-xs text-white/70">
        {showAll || !best.length ? `Tüm teklifler (${all.length}), fiyata göre` : `Stoktaki en ucuz ${best.length} güvenilir teklif`}
      </p>
      {/* Mobile cards */}
      <ul className="space-y-2 md:hidden">
        {sorted.map((o, i) => {
          const low = CONF[o.match] < 0.8;
          return (
            <li key={i} className={cn("rounded-xl border border-white/15 bg-white/5 p-3", low && "opacity-60")}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-white">{o.site}</p>
                  {o.seller && <p className="truncate text-xs text-white/70">{o.seller}</p>}
                </div>
                <p className="tnum shrink-0 font-semibold text-white">{formatTL(effective(o))}</p>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                <StockBadge inStock={o.inStock} dark />
                <Badge tone="ghost">{MATCH_LABEL[o.match]}</Badge>
                {low && <Badge tone="ghost">düşük güven · hesaba katılmadı</Badge>}
                {o.shipping > 0 && <span className="text-white/70">kargo {formatTL(o.shipping)}</span>}
                <a href={safeUrl(o.sourceUrl)} target="_blank" rel="noopener noreferrer" className="ml-auto text-brass-light underline underline-offset-2">
                  Kaynak
                </a>
              </div>
            </li>
          );
        })}
      </ul>
      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-xl border border-white/15 md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">Rakip teklifleri</caption>
          <thead className="bg-white/5 text-left text-xs uppercase tracking-wider text-white/70">
            <tr>
              <th scope="col" className="px-3 py-2 font-semibold">Mağaza</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Fiyat</th>
              <th scope="col" className="px-3 py-2 text-right font-semibold">Kargo</th>
              <th scope="col" className="px-3 py-2 font-semibold">Stok</th>
              <th scope="col" className="px-3 py-2 font-semibold">Eşleşme</th>
              <th scope="col" className="px-3 py-2 font-semibold"><span className="sr-only">Kaynak</span></th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((o, i) => {
              const low = CONF[o.match] < 0.8;
              return (
                <tr key={i} className={cn("border-t border-white/10", low && "opacity-60")}>
                  <td className="px-3 py-2.5">
                    <span className="font-medium text-white">{o.site}</span>
                    {o.seller && <span className="block text-xs text-white/70">{o.seller}</span>}
                  </td>
                  <td className="tnum px-3 py-2.5 text-right font-semibold text-white">{formatTL(o.price)}</td>
                  <td className="tnum px-3 py-2.5 text-right text-white/80">{o.shipping > 0 ? formatTL(o.shipping) : "Ücretsiz"}</td>
                  <td className="px-3 py-2.5"><StockBadge inStock={o.inStock} dark /></td>
                  <td className="px-3 py-2.5 text-xs text-white/80">
                    {MATCH_LABEL[o.match]}
                    {low && <span className="block text-white/70">düşük güven · hesaba katılmadı</span>}
                  </td>
                  <td className="px-3 py-2.5">
                    <a href={safeUrl(o.sourceUrl)} target="_blank" rel="noopener noreferrer" className="text-brass-light underline underline-offset-2">
                      Kaynak
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {(hidden > 0 || showAll) && all.length > best.length && (
        <button
          type="button"
          onClick={() => setShowAll((x) => !x)}
          aria-expanded={showAll}
          className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-white/30 px-4 text-sm font-semibold text-white hover:bg-white/10"
        >
          {showAll ? "Daha az göster" : `Tümünü göster (${all.length})`}
        </button>
      )}
    </>
  );
}

function Slider({
  id,
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={id} className="font-medium text-white/90">{label}</label>
        <span className="tnum font-semibold text-brass-light">{display}</span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-1 h-11 w-full cursor-pointer accent-[#d4b567]"
      />
    </div>
  );
}

export function MarketCard({ kit }: { kit: Kit }) {
  const p = kit.product;
  const [team, setTeam] = useState(false);
  const [cost, setCost] = useState("");
  const [k, setK] = useState(DEFAULTS.k);
  const [v, setV] = useState(DEFAULTS.v);
  const [mMin, setMMin] = useState(DEFAULTS.mMin);
  const [adv, setAdv] = useState<Advantages | null>(null);
  const [weights, setWeights] = useState<Record<AdvantageKey, number>>(DEFAULT_WEIGHTS);
  const [useEps, setUseEps] = useState(false);
  const [eps, setEps] = useState(-8);
  const [panel, setPanel] = useState<PanelSettings | null>(null);

  useEffect(() => {
    const s = loadPanel();
    if (!s) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPanel(s);
    setK(s.k);
    setV(s.v);
    setMMin(s.mMin);
    setAdv(s.advantages);
    setTeam(true);
  }, []);

  const advantages = adv ?? p?.advantages ?? DEFAULTS.advantages;
  const okSources = kit.sources.filter((s) => s.status === "ok").length;
  const lowConfidence = kit.status !== "running" && okSources < 2;

  const result = useMemo(() => {
    if (!p?.price) return null;
    const c = parseFloat(cost.replace(",", "."));
    const inputs = team
      ? { ...DEFAULTS, k, v, mMin, advantages, weights, c: Number.isFinite(c) && c > 0 ? c : null, eps: useEps ? eps : null }
      : { ...DEFAULTS, advantages };
    return computePricing({ ...inputs, p0: p.price, offers: kit.offers });
  }, [p, kit.offers, team, cost, k, v, mMin, advantages, weights, useEps, eps]);

  if (!p || (kit.status === "running" && !kit.offers.length && kit.phase === "collect")) {
    return (
      <Section id="pazar" title="Pazar kartı" eyebrow="Fiyat ve stok" icon={<Scale size={22} />} dark>
        <div className="space-y-3">
          <Skeleton className="h-12 w-48 opacity-20" />
          <Skeleton className="h-4 w-full opacity-20" />
          <Skeleton className="h-24 w-full opacity-20" />
        </div>
      </Section>
    );
  }

  return (
    <Section
      id="pazar"
      title="Pazar kartı"
      eyebrow="Fiyat ve stok · cam kutu fiyat motoru"
      icon={<Scale size={22} />}
      dark
      action={
        <button
          type="button"
          aria-pressed={team}
          onClick={() => setTeam((t) => !t)}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border px-3 text-sm font-semibold",
            team ? "border-brass-light bg-brass-light text-navy" : "border-white/30 text-white hover:bg-white/10",
          )}
        >
          <SlidersHorizontal aria-hidden size={16} /> {team ? "Ekip modu açık" : "Ekip modu"}
        </button>
      }
    >
      {lowConfidence && (
        <p role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-brick/60 bg-brick/25 p-3 text-sm text-white">
          <TriangleExclamationPoint aria-hidden size={18} className="mt-0.5 shrink-0" />
          Yalnızca {okSources} kaynaktan veri alındı. Fiyat önerisi düşük güvenlidir.
        </p>
      )}

      {panel && (
        <p className="mb-4 text-sm text-white/70">
          Panelden: komisyon {formatPct(panel.k)} · marj {formatPct(panel.mMin, 0)} · KDV {formatPct(panel.v, 0)} ·{" "}
          <Link href="/panel" className="font-semibold text-brass-light underline underline-offset-2">Paneli düzenle</Link>
        </p>
      )}

      {/* Recommendation */}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">
            {team ? "Ekip ayarlarıyla öneri" : "Otomatik pilot önerisi"}
          </p>
          {result?.final != null ? (
            <p className="mt-1 font-display text-5xl font-semibold text-brass-light sm:text-6xl">
              <NumberTicker value={result.final} format={formatTL} />
            </p>
          ) : (
            <p className="mt-2 font-display text-2xl font-semibold text-white">
              {result?.notCompetitive ? "Mevcut maliyetle rekabetçi değil" : "Öneri için yeterli veri yok"}
            </p>
          )}
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge tone="ghost"><BadgeCheck aria-hidden size={13} /> İnsan onayı gerekir</Badge>
            {lowConfidence && <Badge className="border-brick/50 bg-brick/30 text-white">düşük güven</Badge>}
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-white/90">{result?.sentence ?? "Rakip fiyatları toplanıyor…"}</p>
          {kit.news?.takeaway && (
            <p className="mt-2 text-sm leading-relaxed text-white/75">
              <a href="#haber" className="font-semibold text-brass-light underline-offset-2 hover:underline">Haber bağlamı:</a> {kit.news.takeaway}
            </p>
          )}
        </div>

        <div className="space-y-2 text-sm">
          {result?.stats && result.PI != null && (
            <p className="rounded-lg bg-white/5 p-3 text-white/90">
              <span className="font-semibold text-white">Konum: </span>
              Fiyatımız stoktaki medyanın <span className="tnum font-semibold">{formatPct(result.PI)}</span>{" "}
              {result.PI >= 0 ? "üstünde" : "altında"}.
            </p>
          )}
          {result?.bertrand && (
            <p className="rounded-lg border border-brick/50 bg-brick/20 p-3 text-white">
              <span className="font-semibold">Fiyat baskısı (Bertrand): </span>
              en ucuz stoklu rakibin <span className="tnum font-semibold">{formatPct(result.g)}</span> üstündeyiz ve farklılaştırıcı avantaj işaretli değil.
            </p>
          )}
          {result && result.cheaperOutOfStock.length > 0 && (
            <p className="rounded-lg border border-teal/50 bg-teal/20 p-3 text-white">
              <span className="font-semibold">Fırsat (Edgeworth): </span>
              {result.cheaperOutOfStock.length} daha ucuz rakip stokta yok; referans, stoktaki en ucuz fiyattır.
            </p>
          )}
          {result && !result.stats && (
            <p className="rounded-lg bg-white/5 p-3 text-white/90">Stokta rakip yok, konum hesaplanamadı. Stoksuz rakipler talebi karşılayamaz (Edgeworth).</p>
          )}
        </div>
      </div>

      {result?.stats && <RangeBar stats={result.stats} p0={p.price ?? 0} rec={result.final} />}

      {/* Team mode */}
      {team && result && (
        <div className="mt-6 grid gap-6 rounded-xl border border-white/15 bg-white/5 p-4 lg:grid-cols-2">
          <div className="space-y-4">
            <div>
              <label htmlFor="cost" className="text-sm font-medium text-white/90">Birim maliyet (KDV hariç, TL) · isteğe bağlı</label>
              <input
                id="cost"
                inputMode="decimal"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="ör. 3300"
                className="mt-1 h-11 w-full rounded-lg border border-white/25 bg-navy px-3 text-white placeholder:text-white/50"
              />
            </div>
            <Slider id="k" label="Kanal komisyonu (k)" value={k} min={0} max={0.3} step={0.005} onChange={setK} display={formatPct(k)} />
            <Slider id="v" label="KDV (v)" value={v} min={0} max={0.2} step={0.01} onChange={setV} display={formatPct(v, 0)} />
            <Slider id="m" label="Minimum marj (m_min)" value={mMin} min={0} max={0.4} step={0.01} onChange={setMMin} display={formatPct(mMin, 0)} />
            <div>
              <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-white/90">
                <input type="checkbox" checked={useEps} onChange={(e) => setUseEps(e.target.checked)} className="h-5 w-5 accent-[#d4b567]" />
                Fiyat esnekliği (ε) · varsayım (v2)
              </label>
              {useEps && (
                <Slider id="eps" label="ε" value={eps} min={-30} max={-1.5} step={0.5} onChange={setEps} display={eps.toLocaleString("tr-TR")} />
              )}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-white/90">Farklılaştırıcı avantajlar (δ, üst sınır %5)</p>
            <p className="mb-2 text-xs text-white/70">Ağırlıklar sezgiseldir; ekibiniz ayarlar.</p>
            <ul className="space-y-1">
              {ADVANTAGE_KEYS.map((key) => (
                <li key={key} className="flex items-center gap-3">
                  <label className="flex min-h-11 flex-1 items-center gap-2 text-sm text-white">
                    <input
                      type="checkbox"
                      checked={advantages[key]}
                      onChange={(e) => setAdv({ ...advantages, [key]: e.target.checked })}
                      className="h-5 w-5 accent-[#d4b567]"
                    />
                    {ADVANTAGE_LABELS[key]}
                  </label>
                  <label className="sr-only" htmlFor={`w-${key}`}>{ADVANTAGE_LABELS[key]} ağırlığı</label>
                  <input
                    id={`w-${key}`}
                    type="range"
                    min={0}
                    max={0.02}
                    step={0.0025}
                    value={weights[key]}
                    onChange={(e) => setWeights({ ...weights, [key]: parseFloat(e.target.value) })}
                    className="h-11 w-24 accent-[#d4b567]"
                  />
                  <span className="tnum w-12 text-right text-xs text-brass-light">{formatPct(weights[key])}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-2">
            <p className="text-sm font-semibold text-white">Hesap adımları</p>
            <dl className="mt-2 grid gap-x-6 gap-y-1.5 font-mono text-[12px] text-white/85 sm:grid-cols-2">
              <div><dt className="inline text-white/60">S (stokta, güven ≥ 0,8): </dt><dd className="inline tnum">{result.S.map((x) => formatTL(x)).join(" · ") || "—"}</dd></div>
              <div><dt className="inline text-white/60">ref = min(S): </dt><dd className="inline tnum">{formatTL(result.ref)}</dd></div>
              <div><dt className="inline text-white/60">PI = (p0 − P50) / P50: </dt><dd className="inline tnum">{result.PI != null ? (result.PI >= 0 ? "+" : "−") + formatPct(result.PI) : "—"}</dd></div>
              <div><dt className="inline text-white/60">g = (p0 − min) / min: </dt><dd className="inline tnum">{result.g != null ? (result.g >= 0 ? "+" : "−") + formatPct(result.g) : "—"}</dd></div>
              <div><dt className="inline text-white/60">δ = Σ w·a: </dt><dd className="inline tnum">{formatPct(result.delta)}</dd></div>
              <div><dt className="inline text-white/60">aday = ref·(1+δ): </dt><dd className="inline tnum">{formatTL(result.candidate)}</dd></div>
              <div><dt className="inline text-white/60">p_taban = (1+v)(c+kargo) / ((1−k)(1−m)): </dt><dd className="inline tnum">{result.pFloor != null ? formatTL(result.pFloor) : "maliyet girilmedi"}</dd></div>
              <div><dt className="inline text-white/60">sonuç = max(p_taban, min(aday, P75)): </dt><dd className="inline tnum">{result.final != null ? formatTL(result.final) : "—"}</dd></div>
              {result.pStarGross != null && (
                <div><dt className="inline text-white/60">Lerner P* (brüt, varsayım): </dt><dd className="inline tnum">{formatTL(result.pStarGross)}</dd></div>
              )}
            </dl>
            <p className="mt-2 text-xs text-white/70">
              Basitleştirme: pazaryerlerinin komisyon üzerinden aldığı KDV v1&apos;de hesaba katılmaz.
            </p>
          </div>
        </div>
      )}

      <div className="mt-6">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-[0.12em] text-white/70">Rakip teklifleri</h3>
        {kit.offers.length ? <OffersList offers={kit.offers} /> : kit.status === "running" ? <Skeleton className="h-24 w-full opacity-20" /> : <p className="text-sm text-white/80">Rakip teklif bulunamadı.</p>}
      </div>

      <p className="mt-5 flex items-start gap-2 border-t border-white/15 pt-4 text-xs leading-relaxed text-white/75">
        <Info aria-hidden size={15} className="mt-0.5 shrink-0" />
        Öneri yalnızca bir karar desteğidir; fiyat değişikliği insan onayı ile yapılır. Belirli bir satıcıyı hedefleyen otomatik kural kurulmaz (Rekabet Kurumu taahhütleri, 2024).
      </p>
    </Section>
  );
}
