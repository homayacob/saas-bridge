import type { Advantages, Offer } from "./pricing";

export type SourceStatus = "pending" | "ok" | "failed";
export interface Source {
  id: string; // S1, S2...
  url: string;
  site: string;
  purpose: string; // "Ürün sayfası", "Fiyat karşılaştırma", "Yorumlar"...
  status: SourceStatus;
  fetchedAt?: string;
  ms?: number;
  mode?: string;
  error?: string;
}

export interface Insight {
  text: string;
  sources: string[]; // urls
}

export interface KitOffer extends Offer {
  sourceUrl: string; // page where this offer was read
  note?: string;
}

export interface Product {
  name: string;
  brand?: string;
  model?: string;
  gtin?: string;
  category?: string;
  site: string;
  url: string;
  price: number | null;
  inStock: boolean | null;
  images: string[];
  rating?: number;
  reviewCount?: number;
  keyFeatures: string[];
  advantages: Advantages;
  warranty?: string | null;
  searchQuery: string;
}

export interface Voice {
  praise: Insight[];
  complaints: Insight[];
  questions: Insight[];
  giveUp: Insight[];
  accessibility: Insight[];
  sampleSize: number;
}

export interface Copy {
  title: string;
  short: string;
  plain: string;
  faq: { q: string; a: string };
  sources: string[];
}

export interface Caption {
  start: number;
  end: number;
  text: string;
}

export type NodeState = "idle" | "running" | "done" | "failed";
export interface Media {
  story?: { title: string; text: string }[];
  scenePrompt?: string;
  sceneUrl?: string;
  sceneAlt?: string;
  detailUrl?: string;
  detailIsReal?: boolean;
  captions?: Caption[];
  video?: { model: string; requestId: string; status: string; url?: string; error?: string };
  nodes: Record<"product" | "story" | "scene" | "detail" | "video" | "captions", NodeState>;
  error?: string;
}

export interface LogLine {
  t: number; // ms since start
  msg: string;
  level: "info" | "ok" | "warn";
}

export type Phase = "collect" | "analyse" | "content" | "video";

export interface Kit {
  id: string;
  createdAt: string;
  inputUrl: string;
  nameQuery?: string;
  status: "running" | "done" | "error";
  phase: Phase;
  product: Product | null;
  offers: KitOffer[];
  voice: Voice | null;
  copy: Copy | null;
  media: Media;
  sources: Source[];
  log: LogLine[];
  wiro: { calls: number; model: string; ms: number };
  warnings: string[];
  error?: string;
}

export type RunEvent = { type: "kit"; kit: Kit } | { type: "error"; message: string; status?: number };
