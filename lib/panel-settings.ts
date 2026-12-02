import { DEFAULTS, type Advantages } from "./pricing";

/** Seller settings from /panel, stored only in this browser (no personal data, KVKK). */
export interface PanelSettings {
  storeName: string;
  sellerType: "company" | "individual";
  k: number;
  v: number;
  mMin: number;
  costPct: number | null; // unit cost as share of current price (VAT excl.), optional
  advantages: Advantages;
  savedAt: string;
}

export const PANEL_KEY = "hoelia-panel-v1";

export const PANEL_DEFAULTS: PanelSettings = {
  storeName: "",
  sellerType: "company",
  k: DEFAULTS.k,
  v: DEFAULTS.v,
  mMin: DEFAULTS.mMin,
  costPct: null,
  advantages: DEFAULTS.advantages,
  savedAt: "",
};

export function loadPanel(): PanelSettings | null {
  try {
    const raw = localStorage.getItem(PANEL_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<PanelSettings>;
    return { ...PANEL_DEFAULTS, ...p, advantages: { ...PANEL_DEFAULTS.advantages, ...(p.advantages ?? {}) } };
  } catch {
    return null;
  }
}

export function savePanel(p: PanelSettings): boolean {
  try {
    localStorage.setItem(PANEL_KEY, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}
