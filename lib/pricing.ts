// Glass-box pricing engine — implements docs/pricing-engine-formulas.md v1 (§1–5, §7).
// §6 (Lerner / eps) is optional and marked "varsayım" in the UI; not part of the v1 tested path.

export type MatchLevel = "gtin" | "model" | "name";
export const CONF: Record<MatchLevel, number> = { gtin: 1.0, model: 0.8, name: 0.5 };
export const MIN_CONF = 0.8;

export interface Offer {
  site: string;
  url: string;
  price: number; // p_i, gross incl. VAT
  shipping: number; // ship_i (0 if free)
  inStock: boolean; // s_i
  match: MatchLevel; // -> conf_i
  seller?: string;
  scrapedAt?: string;
}

export const ADVANTAGE_KEYS = [
  "freeShipping",
  "fasterDelivery",
  "longerWarranty",
  "higherRating",
  "installments",
] as const;
export type AdvantageKey = (typeof ADVANTAGE_KEYS)[number];
export type Advantages = Record<AdvantageKey, boolean>;

export const ADVANTAGE_LABELS: Record<AdvantageKey, string> = {
  freeShipping: "Ücretsiz kargo",
  fasterDelivery: "Daha hızlı teslimat",
  longerWarranty: "Daha uzun garanti",
  higherRating: "Daha yüksek satıcı puanı",
  installments: "Taksit imkânı",
};

export interface PricingInputs {
  p0: number; // our current gross price
  offers: Offer[];
  c?: number | null; // unit cost, VAT-exclusive (optional)
  k: number; // commission on VAT-exclusive price
  v: number; // VAT rate
  mMin: number; // minimum margin on net revenue
  shipOwn: number; // our shipping cost per unit
  advantages: Advantages;
  weights: Record<AdvantageKey, number>; // w_j
  deltaCap: number; // cap on delta
  eps?: number | null; // optional elasticity (v2, assumption)
}

export const DEFAULT_WEIGHTS: Record<AdvantageKey, number> = {
  freeShipping: 0.01,
  fasterDelivery: 0.01,
  longerWarranty: 0.02,
  higherRating: 0.005,
  installments: 0.005,
};

export const DEFAULTS: Omit<PricingInputs, "p0" | "offers"> = {
  c: null,
  k: 0,
  v: 0.2,
  mMin: 0.1,
  shipOwn: 0,
  advantages: {
    freeShipping: false,
    fasterDelivery: false,
    longerWarranty: false,
    higherRating: false,
    installments: false,
  },
  weights: DEFAULT_WEIGHTS,
  deltaCap: 0.05,
  eps: null,
};

export interface Stats {
  min: number;
  p25: number;
  p50: number;
  p75: number;
  max: number;
}

export interface PricingResult {
  S: number[]; // sorted effective prices of the in-stock, high-confidence set
  inSet: Offer[];
  greyed: Offer[]; // conf < 0.8
  stats: Stats | null;
  PI: number | null; // (p0 - P50) / P50
  g: number | null; // (p0 - min) / min
  bertrand: boolean; // price pressure
  cheaperOutOfStock: Offer[]; // Edgeworth: rivals cheaper than ref that cannot supply
  delta: number;
  ref: number | null;
  refOffer: Offer | null;
  candidate: number | null;
  pFloor: number | null;
  pStarGross: number | null;
  final: number | null;
  notCompetitive: boolean;
  change: number | null; // final - p0
  sentence: string;
}

export const effective = (o: Offer) => o.price + (o.shipping || 0);

/** Linear-interpolation percentile on a sorted array (q in [0,1]). */
export function percentile(sorted: number[], q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

/** §5 cost floor. */
export function costFloor(c: number, shipOwn: number, v: number, k: number, mMin: number): number {
  return ((1 + v) * (c + shipOwn)) / ((1 - k) * (1 - mMin));
}

const tl = (n: number) =>
  new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " TL";
const pct = (n: number) =>
  "%" + new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(n * 100);

export function computePricing(inp: PricingInputs): PricingResult {
  const highConf = inp.offers.filter((o) => CONF[o.match] >= MIN_CONF);
  const greyed = inp.offers.filter((o) => CONF[o.match] < MIN_CONF);

  // §1 in-stock set
  const inSet = highConf.filter((o) => o.inStock).sort((a, b) => effective(a) - effective(b));
  const S = inSet.map(effective);
  const stats: Stats | null = S.length
    ? { min: S[0], p25: percentile(S, 0.25), p50: percentile(S, 0.5), p75: percentile(S, 0.75), max: S[S.length - 1] }
    : null;
  const PI = stats ? (inp.p0 - stats.p50) / stats.p50 : null;
  const g = stats ? (inp.p0 - stats.min) / stats.min : null;

  // §4 differentiation premium
  let delta = 0;
  for (const key of ADVANTAGE_KEYS) if (inp.advantages[key]) delta += inp.weights[key];
  delta = Math.min(delta, inp.deltaCap);

  // §2 Bertrand: g > 3% and no differentiation advantage
  const bertrand = g !== null && g > 0.03 && delta === 0;

  // §3 Edgeworth: reference = cheapest in-stock; out-of-stock rivals cheaper than it
  const ref = stats ? stats.min : null;
  const refOffer = inSet[0] ?? null;
  const cheaperOutOfStock =
    ref === null
      ? highConf.filter((o) => !o.inStock)
      : highConf.filter((o) => !o.inStock && effective(o) < ref);

  // §5 floor
  const pFloor = inp.c != null && inp.c > 0 ? costFloor(inp.c, inp.shipOwn, inp.v, inp.k, inp.mMin) : null;

  // §6 optional (assumption): Lerner price, gross, consistent with §5 commission treatment
  let pStarGross: number | null = null;
  if (inp.eps != null && inp.eps < -1 && inp.c != null && inp.c > 0) {
    const mc = inp.c + inp.shipOwn;
    const pStarNet = (mc * inp.eps) / (1 + inp.eps);
    pStarGross = ((1 + inp.v) * pStarNet) / (1 - inp.k);
  }

  // §7 recommendation
  let candidate: number | null = null;
  let final: number | null = null;
  let notCompetitive = false;
  if (ref !== null && stats) {
    candidate = ref * (1 + delta);
    if (pStarGross !== null) candidate = Math.min(candidate, pStarGross);
    if (pFloor !== null && pFloor > stats.p75) {
      notCompetitive = true;
    } else {
      final = Math.max(pFloor ?? -Infinity, Math.min(candidate, stats.p75));
    }
  }
  const change = final !== null ? final - inp.p0 : null;

  // Sentence (Turkish UI, template from §7)
  let sentence: string;
  if (ref === null || !refOffer) {
    sentence = "Stokta yüksek güvenle eşleşen rakip bulunamadı; fiyat konumu hesaplanamadı.";
  } else if (notCompetitive && pFloor !== null && stats) {
    sentence = `Mevcut maliyetle rekabetçi değil: ${pct(inp.mMin)} marj tabanınız ${tl(pFloor)}, stoktaki rakiplerin P75 seviyesi ${tl(stats.p75)}.`;
  } else {
    const sign = change! > 0 ? "+" : change! < 0 ? "−" : "±";
    const parts = [
      `Önerilen fiyat ${tl(final!)} (şu ana göre ${sign}${tl(Math.abs(change!))}).`,
      `Stokta en ucuz rakip ${tl(ref)} (${refOffer.site}).`,
    ];
    if (cheaperOutOfStock.length) parts.push(`${cheaperOutOfStock.length} daha ucuz rakip stokta yok.`);
    if (pFloor !== null) parts.push(`${pct(inp.mMin)} marjdaki tabanınız ${tl(pFloor)}.`);
    sentence = parts.join(" ");
  }

  return {
    S, inSet, greyed, stats, PI, g, bertrand, cheaperOutOfStock, delta, ref, refOffer,
    candidate, pFloor, pStarGross, final, notCompetitive, change, sentence,
  };
}
