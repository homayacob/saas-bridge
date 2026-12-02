// Deterministic page helpers: JSON-LD, HTML -> text, embedded review texts, PII stripping.

export interface LdProduct {
  name?: string;
  brand?: string;
  gtin?: string;
  mpn?: string;
  sku?: string;
  images: string[];
  price?: number;
  currency?: string;
  availability?: "in" | "out" | "unknown";
  rating?: number;
  reviewCount?: number;
  reviews: string[]; // review bodies only, never authors
}

type Json = Record<string, unknown>;

function flatten(node: unknown, out: Json[] = []): Json[] {
  if (Array.isArray(node)) node.forEach((n) => flatten(n, out));
  else if (node && typeof node === "object") {
    const o = node as Json;
    out.push(o);
    if (o["@graph"]) flatten(o["@graph"], out);
    if (o.hasVariant) flatten(o.hasVariant, out);
  }
  return out;
}

const num = (v: unknown) => {
  if (v == null) return undefined;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[^\d.,]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : undefined;
};

export function parseJsonLd(html: string): LdProduct {
  const res: LdProduct = { images: [], reviews: [] };
  const blocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  const nodes: Json[] = [];
  for (const b of blocks) {
    const body = b.replace(/^<script[^>]*>/i, "").replace(/<\/script>$/i, "").trim();
    try {
      flatten(JSON.parse(body), nodes);
    } catch {
      /* ignore broken block */
    }
  }
  const products = nodes.filter((n) => {
    const t = n["@type"];
    const types = Array.isArray(t) ? t : [t];
    return types.some((x) => x === "Product" || x === "ProductGroup" || x === "Book");
  });
  for (const p of products) {
    res.name ??= p.name ? decodeEntities(String(p.name)) : undefined;
    const brand = p.brand as Json | string | undefined;
    const bn = typeof brand === "string" ? brand : (brand?.name as string) || undefined;
    res.brand ??= bn ? decodeEntities(bn) : undefined;
    res.gtin ??= (p.gtin13 || p.gtin || p.gtin14 || p.gtin8 || p.isbn) as string | undefined;
    res.mpn ??= p.mpn as string | undefined;
    res.sku ??= p.sku as string | undefined;
    const imgs = ([] as unknown[]).concat(p.image ?? []).flat(3);
    for (const im of imgs) {
      const u = typeof im === "string" ? im : ((im as Json)?.url as string) || ((im as Json)?.contentUrl as string);
      if (typeof u === "string" && u && !res.images.includes(u)) res.images.push(u);
    }
    const offers = ([] as unknown[]).concat(p.offers ?? []) as Json[];
    for (const of of offers) {
      const price = num(of.price ?? of.lowPrice);
      if (price && res.price === undefined) {
        res.price = price;
        res.currency = (of.priceCurrency as string) || "TRY";
      }
      const av = String(of.availability ?? "");
      if (av && res.availability === undefined) res.availability = /InStock|LimitedAvailability|PreOrder/i.test(av) ? "in" : /OutOfStock|SoldOut|Discontinued/i.test(av) ? "out" : "unknown";
    }
    const ar = p.aggregateRating as Json | undefined;
    if (ar) {
      res.rating ??= num(ar.ratingValue);
      res.reviewCount ??= num(ar.reviewCount ?? ar.ratingCount);
    }
    const reviews = ([] as unknown[]).concat(p.review ?? []) as Json[];
    for (const r of reviews) {
      const body = (r.reviewBody || r.description) as string | undefined;
      if (body && body.length > 8) res.reviews.push(stripPII(decodeEntities(body))); // author deliberately dropped (KVKK)
    }
  }
  return res;
}

export function metaContent(html: string, prop: string): string | undefined {
  const re = new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*content=["']([^"']+)["']`, "i");
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${prop}["']`, "i");
  return html.match(re)?.[1] ?? html.match(re2)?.[1];
}

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
export function decodeEntities(s: string) {
  return s
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
}

/** Visible text of a page, simplified for the LLM. */
export function htmlToText(html: string, max = 14000): string {
  const text = decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|iframe|template)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<img[^>]*\balt=["']([^"']{2,40})["'][^>]*>/gi, " [$1] ")
      .replace(/<(br|\/p|\/div|\/li|\/h\d|\/tr)[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/\n\s*\n+/g, "\n")
    .trim();
  return stripPII(text).slice(0, max);
}

/** Review/Q&A strings embedded as JSON in JS-rendered pages (e.g. Trendyol "comment"). Author fields never read. */
export function embeddedTexts(html: string, limit = 60): string[] {
  const re = /"(comment|commentText|reviewText|reviewBody|review|content|question|answer|questionText|answerText|text)"\s*:\s*"((?:[^"\\]|\\.){20,700})"/g;
  const out = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) && out.size < limit) {
    try {
      const s = JSON.parse(`"${m[2]}"`) as string;
      if (/<|\{|function|https?:\/\//.test(s)) continue;
      out.add(`${/question/i.test(m[1]) ? "[SORU] " : /answer/i.test(m[1]) ? "[CEVAP] " : ""}${stripPII(s)}`);
    } catch {
      /* skip */
    }
  }
  return [...out];
}

/** KVKK: mask masked-name patterns, handles, emails and phone numbers. */
export function stripPII(s: string): string {
  return s
    .replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, "[e-posta]")
    .replace(/(\+?90[\s-]?)?0?5\d{2}[\s-]?\d{3}[\s-]?\d{2}[\s-]?\d{2}/g, "[telefon]")
    .replace(/@[A-Za-z0-9_.]{3,}/g, "[kullanıcı]")
    .replace(/\b[A-ZÇĞİÖŞÜ][a-zçğıöşü]?\*{2,}(\s+[A-ZÇĞİÖŞÜ][a-zçğıöşü]?\*{2,})*/g, "[müşteri]");
}

/** Absolute URL helper. */
export function abs(u: string, base: string) {
  try {
    return new URL(u, base).toString();
  } catch {
    return u;
  }
}

/** Akakçe search: product result links (title + url). */
export function akakceResults(html: string, base = "https://www.akakce.com"): { title: string; url: string }[] {
  const out: { title: string; url: string }[] = [];
  const re = /<a[^>]+href="([^"]*en-ucuz-[^"]*fiyati,\d+\.html)"[^>]*?(?:title="([^"]*)")?[^>]*>/gi;
  let m: RegExpExecArray | null;
  const seen = new Set<string>();
  while ((m = re.exec(html)) && out.length < 12) {
    const url = abs(m[1], base);
    if (seen.has(url)) continue;
    seen.add(url);
    const slug = url.match(/en-ucuz-(.*?)-fiyati/)?.[1]?.replace(/-/g, " ") ?? "";
    out.push({ title: decodeEntities(m[2] || slug), url });
  }
  return out;
}

/** Known review / Q&A page patterns for the input page. */
export function reviewCandidates(url: string): { url: string; kind: "reviews" | "qa" }[] {
  const u = new URL(url);
  const clean = `${u.origin}${u.pathname}`.replace(/\/$/, "");
  const host = u.hostname;
  const out: { url: string; kind: "reviews" | "qa" }[] = [];
  if (host.includes("trendyol.com")) {
    out.push({ url: `${clean}/yorumlar`, kind: "reviews" }, { url: `${clean}/saticiya-sor`, kind: "qa" });
  } else if (host.includes("hepsiburada.com")) {
    out.push({ url: `${clean}-yorumlari`, kind: "reviews" });
  } else if (host.includes("petlebi.com")) {
    out.push({ url: clean.replace(/\.html$/, "-yorumlari.html"), kind: "reviews" });
  } else if (host.includes("kitapyurdu.com")) {
    const id = u.pathname.match(/\/(\d+)\.html/)?.[1];
    if (id) out.push({ url: `${u.origin}/index.php?route=product/product/reviewAll&product_id=${id}`, kind: "reviews" });
  }
  return out;
}

export function asinFrom(url: string): string | undefined {
  return url.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/)?.[1];
}

export function siteName(url: string): string {
  const h = new URL(url).hostname.replace(/^www\./, "");
  const map: Record<string, string> = {
    "trendyol.com": "Trendyol", "hepsiburada.com": "Hepsiburada", "amazon.com.tr": "Amazon TR", "akakce.com": "Akakçe",
    "mediamarkt.com.tr": "MediaMarkt", "vatanbilgisayar.com": "Vatan", "kitapyurdu.com": "Kitapyurdu", "decathlon.com.tr": "Decathlon",
    "petlebi.com": "Petlebi", "toyzzshop.com": "Toyzz Shop", "arzum.com.tr": "Arzum", "n11.com": "n11", "teknosa.com": "Teknosa",
  };
  return map[h] ?? h;
}

/** Collect large product photos from the page (gallery), preferring the JSON-LD image's folder; skips thumbs, icons, logos. */
export function harvestImages(html: string, seed: string[], pageUrl: string, limit = 8): string[] {
  const urls = new Set<string>();
  const re = /(?:src|data-src|data-zoom-image|data-large|data-original|href|content|srcset)=["']([^"'\s]+\.(?:jpe?g|png|webp)(?:\?[^"'\s]*)?)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) urls.add(abs(m[1].replace(/&amp;/g, "&"), pageUrl));
  const jsonRe = /"(https?:\\?\/\\?\/[^"]+?\.(?:jpe?g|png|webp))"/gi;
  while ((m = jsonRe.exec(html))) urls.add(m[1].replace(/\\\//g, "/"));
  const bad = /(thumb|small|icon|logo|sprite|banner|badge|avatar|payment|kargo|flag|placeholder|1x1|pixel|_xs|_s\.)/i;
  const seedDirs = seed.map((u) => {
    try {
      const x = new URL(u);
      return x.host + x.pathname.replace(/\/(thumb|small|mini)\//i, "/").split("/").slice(0, -1).join("/");
    } catch {
      return "";
    }
  }).filter(Boolean);
  const all = [...urls].filter((u) => /^https?:\/\//.test(u));
  const inFolder = all.filter((u) => seedDirs.some((d) => u.replace(/^https?:\/\//, "").startsWith(d)) && !bad.test(u));
  const productish = all.filter((u) => /product|urun|upload|images\/I\/|\/p\/|prod/i.test(u) && !bad.test(u));
  const out = [...new Set([...inFolder, ...seed.filter((u) => !bad.test(u)), ...productish, ...seed])];
  return out.slice(0, limit);
}

/** Google News RSS items (title, link, source, date). */
export function parseNewsRss(xml: string, limit = 12): { title: string; url: string; source: string; date?: string }[] {
  const out: { title: string; url: string; source: string; date?: string }[] = [];
  const items = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  for (const it of items.slice(0, limit)) {
    const get = (tag: string) => decodeEntities((it.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"))?.[1] ?? "").replace(/<!\[CDATA\[|\]\]>/g, "").trim());
    const title = get("title");
    const url = get("link");
    if (!title || !url) continue;
    out.push({ title: stripPII(title), url, source: get("source") || "", date: get("pubDate") || undefined });
  }
  return out;
}

/** KVKK: remove reviewer identity fields from raw page/JSON dumps before they are stored anywhere. */
export function sanitizeDump(body: string): string {
  return stripPII(
    body.replace(
      /"(author|authorName|userFullName|userName|username|nickname|nickName|reviewer|reviewerName|customerName|displayName|fullName|firstName|lastName|profileUrl|profileImage|avatar|userImage|userId)"\s*:\s*("(?:[^"\\]|\\.)*"|\{[^{}]*\}|\d+)/g,
      '"$1":"[gizlendi]"',
    ),
  );
}
