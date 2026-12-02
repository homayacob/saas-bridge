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
  /** Evidence-based 3-beat story (notebook): ethos (trust), pathos (emotion), logos (logic). */
  beats?: Beat[];
  /** On-demand video variants per sales channel (partner), e.g. "marketplace" 1:1, "reels" 9:16, "web" 16:9. */
  channels?: Record<string, ChannelVideo>;
}

export type Appeal = "ethos" | "pathos" | "logos";
export interface Beat {
  appeal: Appeal;
  title: string; // short Turkish heading
  text: string; // 1-2 Turkish sentences for the product page / voice-over
  evidence: string; // the fact it rests on (rating, review quote theme, price position, spec)
  sources: string[]; // urls backing the evidence
  imageUrl?: string; // generated from the real photo
  alt?: string; // alt text for the image
  state: NodeState;
}

export interface ChannelVideo {
  channel: string;
  label: string;
  aspect: "1:1" | "9:16" | "16:9";
  state: NodeState;
  sceneUrl?: string;
  video?: { model: string; requestId: string; status: string; url?: string; error?: string };
  error?: string;
}

export interface NewsItem {
  title: string;
  url: string;
  source: string; // publisher/site
  date?: string;
  summary: string; // one sentence, Turkish
  impact: "up" | "down" | "neutral"; // expected effect on price pressure
  why: string; // short reason for the impact label
}

export interface NewsIdea {
  title: string; // short action title (Turkish)
  action: string; // what the category team should do
  type: "kampanya" | "fiyat" | "içerik" | "stok";
  newsUrl?: string; // the news item it comes from
}

export interface News {
  items: NewsItem[];
  ideas?: NewsIdea[];
  takeaway: string; // one-sentence pricing context from the news
  query: string;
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
  ownerId?: string; // account that created the kit (no personal data: username-based accounts)
  status: "running" | "done" | "error";
  phase: Phase;
  product: Product | null;
  offers: KitOffer[];
  voice: Voice | null;
  copy: Copy | null;
  news?: News | null;
  media: Media;
  sources: Source[];
  log: LogLine[];
  wiro: { calls: number; model: string; ms: number };
  warnings: string[];
  error?: string;
}

export type RunEvent = { type: "kit"; kit: Kit } | { type: "error"; message: string; status?: number };
