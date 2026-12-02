// Scrape.do client — live fetch on every request (no cache).
import "server-only";

export interface ScrapeResult {
  url: string;
  ok: boolean;
  status: number;
  body: string;
  ms: number;
  fetchedAt: string;
  mode: string;
  error?: string;
}

interface Mode {
  name: string;
  render?: boolean;
  super?: boolean;
  geo?: boolean;
}

const BLOCK_MARKERS = [
  "Access Denied",
  "captcha",
  "Just a moment",
  "cf-chl",
  "Güvenlik doğrulaması",
  "Request unsuccessful",
  "Pardon Our Interruption",
];

function looksBlocked(body: string) {
  if (/^\s*(<\?xml[^>]*>\s*)?<rss/i.test(body)) return false; // RSS feeds can be small and are never a block page
  if (body.length < 3000) return true;
  if (body.length > 60000) return false; // real pages often mention "captcha" in scripts
  const head = body.slice(0, 20000);
  return BLOCK_MARKERS.some((m) => head.includes(m));
}

/** Attempt order per domain (cheapest first, escalate on block). */
export function modesFor(url: string): Mode[] {
  const host = new URL(url).hostname;
  const plain: Mode = { name: "plain", geo: true };
  const render: Mode = { name: "render", render: true, geo: true };
  const sup: Mode = { name: "super", super: true, geo: true };
  const supRender: Mode = { name: "super+render", super: true, render: true, geo: true };
  if (/hepsiburada|decathlon|cimri|epey|n11/.test(host)) return [sup, supRender];
  if (/toyzzshop|mediamarkt/.test(host)) return [render, supRender];
  if (/amazon\./.test(host)) return [sup, supRender];
  return [plain, render, supRender];
}

async function once(url: string, mode: Mode, timeoutMs: number, outer?: AbortSignal, accept?: (body: string) => boolean): Promise<ScrapeResult> {
  const token = process.env.SCRAPEDO_TOKEN;
  const started = Date.now();
  const fetchedAt = new Date().toISOString();
  if (!token) return { url, ok: false, status: 0, body: "", ms: 0, fetchedAt, mode: mode.name, error: "SCRAPEDO_TOKEN missing" };
  const qs = new URLSearchParams({ token, url });
  if (mode.render) qs.set("render", "true");
  if (mode.super) qs.set("super", "true");
  if (mode.geo) qs.set("geoCode", "tr");
  qs.set("timeout", String(Math.max(5000, timeoutMs - 2000)));
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  outer?.addEventListener("abort", () => ctrl.abort());
  try {
    const res = await fetch(`https://api.scrape.do/?${qs}`, { signal: ctrl.signal, cache: "no-store" });
    const body = await res.text();
    const ok = res.ok && !looksBlocked(body) && (!accept || accept(body));
    return { url, ok, status: res.status, body, ms: Date.now() - started, fetchedAt, mode: mode.name, error: ok ? undefined : `HTTP ${res.status}${res.ok ? " (engellendi/boş)" : ""}` };
  } catch (e) {
    const aborted = (e as Error).name === "AbortError";
    return { url, ok: false, status: 0, body: "", ms: Date.now() - started, fetchedAt, mode: mode.name, error: aborted ? "zaman aşımı" : (e as Error).message };
  } finally {
    clearTimeout(t);
  }
}

/**
 * Hedged fetch: start the cheapest mode at once, start the next (heavier) mode if the first has not
 * succeeded after a short delay or failed; first successful response wins, the others are aborted.
 */
export async function scrape(url: string, budgetMs = 40000, accept?: (body: string) => boolean): Promise<ScrapeResult> {
  const modes = modesFor(url);
  const delays = [0, 9000, 18000];
  const started = Date.now();
  const stop = new AbortController();
  return new Promise<ScrapeResult>((resolve) => {
    let done = false;
    let launched = 0;
    let finished = 0;
    let last: ScrapeResult | null = null;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const finish = (r: ScrapeResult) => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      stop.abort();
      resolve(r);
    };
    const launch = (i: number) => {
      if (done || i >= modes.length || i < launched) return;
      launched = i + 1;
      const left = budgetMs - (Date.now() - started);
      if (left < 5000) return;
      once(url, modes[i], Math.min(left, modes[i].render ? 35000 : 25000), stop.signal, accept).then((r) => {
        finished++;
        if (r.ok) return finish(r);
        last = r;
        if (launched < modes.length) launch(launched); // failed fast: escalate now
        else if (finished >= launched) finish(last);
      });
    };
    modes.forEach((_, i) => timers.push(setTimeout(() => launch(i), delays[i] ?? 20000)));
    timers.push(
      setTimeout(
        () => finish(last ?? { url, ok: false, status: 0, body: "", ms: Date.now() - started, fetchedAt: new Date().toISOString(), mode: "none", error: "zaman aşımı" }),
        budgetMs,
      ),
    );
  });
}

/** Scrape.do Amazon plugin (structured product data). */
export async function amazonPdp(asin: string): Promise<ScrapeResult> {
  const token = process.env.SCRAPEDO_TOKEN!;
  const started = Date.now();
  const fetchedAt = new Date().toISOString();
  const url = `https://www.amazon.com.tr/dp/${asin}`;
  try {
    const qs = new URLSearchParams({ token, asin, geocode: "tr" });
    const res = await fetch(`https://api.scrape.do/plugin/amazon/pdp?${qs}`, { cache: "no-store", signal: AbortSignal.timeout(30000) });
    const body = await res.text();
    return { url, ok: res.ok && body.length > 200, status: res.status, body, ms: Date.now() - started, fetchedAt, mode: "amazon-plugin", error: res.ok ? undefined : `HTTP ${res.status}` };
  } catch (e) {
    return { url, ok: false, status: 0, body: "", ms: Date.now() - started, fetchedAt, mode: "amazon-plugin", error: (e as Error).message };
  }
}

/** Scrape.do Google Search plugin (fallback source discovery). */
export async function googleSearch(q: string): Promise<{ title: string; link: string; snippet?: string }[]> {
  const token = process.env.SCRAPEDO_TOKEN!;
  try {
    const qs = new URLSearchParams({ token, q, gl: "tr", hl: "tr" });
    const res = await fetch(`https://api.scrape.do/plugin/google/search?${qs}`, { cache: "no-store", signal: AbortSignal.timeout(25000) });
    if (!res.ok) return [];
    const j = await res.json();
    const items = j.organic_results ?? j.organicResults ?? j.results ?? [];
    return items.slice(0, 10).map((r: Record<string, string>) => ({ title: r.title, link: r.link ?? r.url, snippet: r.snippet }));
  } catch {
    return [];
  }
}

/** A real product page (not a homepage/redirect shell): schema.org product, og:type product, or JSON from a plugin. */
export function isProductPage(body: string): boolean {
  if (body.trimStart().startsWith("{")) return true;
  return (
    /"@type"\s*:\s*"(Product|ProductGroup|Book|IndividualProduct)"/.test(body) ||
    /og:type["'][^>]*content=["']product/i.test(body) ||
    /itemtype=["']https?:\/\/schema\.org\/Product/i.test(body) ||
    /"(price|salePrice|sellingPrice|discountedPrice)"\s*:\s*"?\d/.test(body)
  );
}
