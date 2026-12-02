// Agent orchestrator: Scrape.do fetches, Wiro decides and analyses, fal generates.
import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { amazonPdp, googleSearch, isProductPage, scrape, type ScrapeResult } from "./scrapedo";
import { wiroJSON } from "./wiro";
import { editScene, rehost, submitVideo } from "./fal";
import {
  akakceResults, asinFrom, decodeEntities, embeddedTexts, sanitizeDump, harvestImages, htmlToText, metaContent, parseJsonLd, parseNewsRss, reviewCandidates, siteName, stripPII,
} from "./extract";
import { computePricing, DEFAULTS } from "./pricing";
import { BEATS_SYSTEM, CHOOSE_SYSTEM, COPY_SYSTEM, IDENTIFY_SYSTEM, NEWS_SYSTEM, OFFERS_SYSTEM, STORY_SYSTEM, VOICE_SYSTEM } from "./prompts";
import type { Appeal, Beat, Insight, Kit, KitOffer, NewsItem, Product, Source } from "./types";
import type { MatchLevel } from "./pricing";

export function newKit(id: string, inputUrl: string, nameQuery?: string): Kit {
  return {
    id, createdAt: new Date().toISOString(), inputUrl, nameQuery, status: "running", phase: "collect",
    product: null, offers: [], voice: null, copy: null,
    media: { nodes: { product: "idle", story: "idle", scene: "idle", detail: "idle", video: "idle", captions: "idle" } },
    sources: [], log: [], wiro: { calls: 0, model: "", ms: 0 }, warnings: [],
  };
}

async function saveSample(name: string, body: string) {
  if (process.env.VERCEL) return; // read-only FS on Vercel; samples are collected in local test runs
  try {
    const dir = path.join(process.cwd(), "samples");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, name), sanitizeDump(body));
  } catch {
    /* ignore */
  }
}

const slug = (s: string) => s.replace(/^https?:\/\//, "").replace(/[^a-z0-9]+/gi, "-").slice(0, 60);

interface Identity {
  name: string; brand: string | null; model: string | null; gtin: string | null; category: string | null;
  price: number | null; inStock: boolean | null; shippingFree: boolean | null; fasterDelivery: boolean | null;
  warranty: string | null; warrantyMonths: number | null; installments: boolean | null; sellerRating: number | null;
  keyFeatures: string[]; searchQuery: string;
}

export async function runAgent(kit: Kit, emit: (k: Kit) => void, onCheckpoint?: (k: Kit) => Promise<void>): Promise<Kit> {
  const t0 = Date.now();
  const log = (msg: string, level: "info" | "ok" | "warn" = "info") => {
    kit.log.push({ t: Date.now() - t0, msg, level });
    emit(kit);
  };
  let sid = 0;
  const addSource = (url: string, purpose: string): Source => {
    const s: Source = { id: `S${++sid}`, url, site: siteName(url), purpose, status: "pending" };
    kit.sources.push(s);
    emit(kit);
    return s;
  };
  const finish = (s: Source, r: ScrapeResult) => {
    Object.assign(s, { status: r.ok ? "ok" : "failed", fetchedAt: r.fetchedAt, ms: r.ms, mode: r.mode, error: r.error });
    log(r.ok ? `${s.site} · ${s.purpose} alındı (${(r.ms / 1000).toFixed(1)} sn)` : `${s.site} · ${s.purpose} yanıt vermedi (${r.error})`, r.ok ? "ok" : "warn");
    if (r.ok) void saveSample(`${s.id}-${slug(r.url)}-${Date.now()}.${r.body.trimStart().startsWith("{") ? "json" : "html"}`, r.body);
  };
  const wiro = async <T,>(label: string, system: string, user: string, maxTokens = 4000): Promise<T> => {
    log(`Wiro · ${label}…`);
    const r = await wiroJSON<T>(system, user, { maxTokens });
    kit.wiro.calls++;
    kit.wiro.ms += r.ms;
    kit.wiro.model = r.model;
    log(`Wiro · ${label} tamam (${(r.ms / 1000).toFixed(1)} sn)`, "ok");
    return r.data;
  };

  // ── 1. Input page (Scrape.do) ─────────────────────────────────────────────
  log("Ajan başladı: ürün sayfası Scrape.do ile canlı taranıyor");
  const inputSrc = addSource(kit.inputUrl, "Ürün sayfası (fiyat, stok, yorum)");
  const asin = asinFrom(kit.inputUrl);
  let page = asin ? await amazonPdp(asin) : await scrape(kit.inputUrl, 55000, isProductPage);
  if (asin && !page.ok) page = await scrape(kit.inputUrl, 45000, isProductPage);
  finish(inputSrc, page);
  let substitute = false;
  if (!page.ok) {
    const slugName =
      kit.nameQuery ||
      decodeURIComponent(new URL(kit.inputUrl).pathname.split("/").filter(Boolean).pop() ?? "")
        .replace(/\.html?$/, "")
        .replace(/-(p|pm|hbc)[-_][a-z0-9]+$/i, "")
        .replace(/[-_]+/g, " ")
        .trim();
    log(`Ürün sayfası okunamadı; “${slugName}” adıyla karşılaştırma kaynaklarından devam ediliyor`, "warn");
    const fbUrl = `https://www.akakce.com/arama/?q=${encodeURIComponent(slugName.split(" ").slice(0, 6).join(" "))}`;
    const fbSrc = addSource(fbUrl, "Ürün araması (yedek)");
    const fb = await scrape(fbUrl, 25000);
    finish(fbSrc, fb);
    const first = fb.ok ? akakceResults(fb.body)[0] : undefined;
    if (first) {
      const s2 = addSource(first.url, "Ürün bilgisi (yedek kaynak)");
      const p2 = await scrape(first.url, 30000);
      finish(s2, p2);
      if (p2.ok) {
        page = p2;
        substitute = true;
        kit.warnings.push("Ürün sayfası okunamadı; ürün bilgisi karşılaştırma kaynağından alındı, mağazanızın güncel fiyatı bilinmiyor.");
      }
    }
    if (!page.ok) throw new Error(`Ürün sayfasına ulaşılamadı (${page.error ?? "bilinmeyen hata"}). Linki kontrol edip tekrar deneyin ya da ürün adını da yazın.`);
  }

  let html = page.body;
  const isJson = html.trimStart().startsWith("{");
  let ld = isJson ? ({ images: [] as string[], reviews: [] as string[] } as ReturnType<typeof parseJsonLd>) : parseJsonLd(html);
  let jsonText = "";
  if (isJson) {
    // Amazon plugin JSON: keep product facts, keep review title/body only (author/profile dropped — KVKK).
    try {
      const a = JSON.parse(html) as Record<string, unknown> & { reviews?: { title?: string; body?: string; rating?: number }[]; images?: { url?: string }[] };
      const reviews = (a.reviews ?? []).map((r) => stripPII([r.title, r.body].filter(Boolean).join(". "))).filter((t) => t.length > 8);
      ld = {
        ...ld,
        name: (a.name as string) || undefined,
        brand: (a.brand as string) || undefined,
        price: typeof a.price === "number" ? (a.price as number) : undefined,
        availability: a.in_stock === true ? "in" : a.in_stock === false ? "out" : "unknown",
        rating: typeof a.rating === "number" ? (a.rating as number) : undefined,
        reviewCount: typeof a.total_ratings === "number" ? (a.total_ratings as number) : undefined,
        images: (a.images ?? []).map((i) => i.url).filter(Boolean) as string[],
        reviews,
      };
      const facts = { name: a.name, brand: a.brand, price: a.price, list_price: a.list_price, currency: a.currency, in_stock: a.in_stock, rating: a.rating, total_ratings: a.total_ratings, shipping: a.shipping, about_item: a.about_item, technical_details: a.technical_details, category_path: a.category_path };
      jsonText = JSON.stringify(facts).slice(0, 12000);
      html = JSON.stringify({ ...a, reviews: undefined }); // never keep raw reviews with authors
    } catch {
      jsonText = stripPII(html.replace(/"author"\s*:\s*"[^"]*"/g, "")).slice(0, 12000);
    }
  }
  const pageText = isJson ? jsonText : htmlToText(html, 12000);
  const ogImage = isJson ? undefined : metaContent(html, "og:image");
  const extraImgs = isJson ? [...new Set(html.match(/https:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9%._+-]+\.jpg/g) ?? [])] : [];
  const inputReviews = [...ld.reviews, ...(isJson ? [] : embeddedTexts(html, 40))];

  // ── 2. Wiro ① identify ────────────────────────────────────────────────────
  const id = await wiro<Identity>(
    "ürün kimliği çıkarılıyor",
    IDENTIFY_SYSTEM,
    `URL: ${kit.inputUrl}\nSite: ${siteName(kit.inputUrl)}\nKullanıcının verdiği ürün adı (varsa): ${kit.nameQuery ?? "-"}\n` +
      `schema.org: ${JSON.stringify({ name: ld.name, brand: ld.brand, gtin: ld.gtin, mpn: ld.mpn, price: ld.price, availability: ld.availability, rating: ld.rating, reviewCount: ld.reviewCount })}\n\nSayfa metni:\n${pageText}`,
    2500,
  );
  const seedImgs = [...new Set([...ld.images, ...(ogImage ? [ogImage] : []), ...extraImgs])]
    .filter((u): u is string => typeof u === "string")
    .map((u) => (u.startsWith("//") ? `https:${u}` : u))
    .filter((u) => /^https?:\/\//.test(u));
  const images = isJson ? seedImgs.slice(0, 8) : harvestImages(html, seedImgs, kit.inputUrl, 8);
  const rating = id.sellerRating ?? 0;
  const product: Product = {
    name: id.name || ld.name || kit.nameQuery || (isJson ? "" : decodeEntities(html.match(/<title>([^<]{3,160})<\/title>/i)?.[1] ?? "").split("|")[0].trim()) || "Ürün",
    brand: id.brand ?? ld.brand ?? undefined,
    model: id.model ?? ld.mpn ?? undefined,
    gtin: id.gtin ?? ld.gtin ?? undefined,
    category: id.category ?? undefined,
    site: siteName(kit.inputUrl),
    url: kit.inputUrl,
    price: substitute ? null : ld.price ?? id.price ?? null,
    inStock: ld.availability === "in" ? true : ld.availability === "out" ? false : id.inStock,
    images,
    rating: ld.rating,
    reviewCount: ld.reviewCount,
    keyFeatures: (id.keyFeatures ?? []).slice(0, 6),
    warranty: id.warranty,
    advantages: {
      freeShipping: !!id.shippingFree,
      fasterDelivery: !!id.fasterDelivery,
      longerWarranty: (id.warrantyMonths ?? 0) > 24,
      higherRating: rating >= 9 || (rating > 0 && rating <= 5 && rating >= 4.7),
      installments: !!id.installments,
    },
    searchQuery: id.searchQuery || [id.brand, id.model].filter(Boolean).join(" ") || id.name,
  };
  kit.product = product;
  kit.media.nodes.product = images.length ? "done" : "failed";
  log(`Ürün: ${product.name}${product.price ? ` · ${product.price} TL` : ""}`, "ok");
  if (onCheckpoint) void onCheckpoint(kit);

  // ── 3. Media track (fal), runs in parallel ───────────────────────────────
  const media = mediaTrack(kit, product, log, wiro).catch((e) => {
    kit.media.error = (e as Error).message;
    log(`Medya: ${(e as Error).message}`, "warn");
  });

  // ── 3b. News signals (Scrape.do → Google News RSS, Wiro analysis), parallel ─
  const newsTask = (async () => {
    const q = [product.brand, product.model || product.searchQuery].filter(Boolean).join(" ") || product.searchQuery;
    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=tr&gl=TR&ceid=TR:tr`;
    const s = addSource(rssUrl, "Güncel haberler");
    const r = await scrape(rssUrl, 25000);
    finish(s, r);
    const list = r.ok ? parseNewsRss(r.body, 12) : [];
    if (!list.length) {
      kit.news = { items: [], takeaway: "Fiyatı etkileyecek güncel bir haber bulunamadı.", query: q };
      return;
    }
    const out = await wiro<{ items: { index: number; summary: string; impact: NewsItem["impact"]; why: string }[]; takeaway: string; ideas?: { title: string; action: string; type: string; fromIndex: number | null }[] }>(
      "haber sinyalleri analizi",
      NEWS_SYSTEM,
      `Ürün: ${product.name} · Marka: ${product.brand ?? "-"} · Kategori: ${product.category ?? "-"} · Bugün: ${new Date().toISOString().slice(0, 10)}\n` +
        list.map((n, i) => `[${i}] ${n.title} — ${n.source} — ${n.date ?? ""}`).join("\n"),
      1800,
    );
    kit.news = {
      query: q,
      takeaway: out.takeaway || "Fiyatı etkileyecek güncel bir haber bulunamadı.",
      ideas: (out.ideas ?? []).slice(0, 3).map((x) => ({
        title: x.title,
        action: x.action,
        type: (["kampanya", "fiyat", "içerik", "stok"].includes(x.type) ? x.type : "kampanya") as "kampanya" | "fiyat" | "içerik" | "stok",
        newsUrl: x.fromIndex != null ? list[x.fromIndex]?.url : undefined,
      })),
      items: (out.items ?? [])
        .filter((x) => list[x.index])
        .slice(0, 5)
        .map((x) => ({ title: list[x.index].title, url: list[x.index].url, source: list[x.index].source, date: list[x.index].date, summary: x.summary, impact: ["up", "down", "neutral"].includes(x.impact) ? x.impact : "neutral", why: x.why })),
    };
    emit(kit);
  })().catch((e) => log(`Haber analizi: ${(e as Error).message}`, "warn"));

  // ── 4. Source choice (Wiro ②) ────────────────────────────────────────────
  const reviewCands = reviewCandidates(kit.inputUrl);
  // Two parallel Akakçe queries: as written, and without code-like tokens (e.g. "MTJV3TU/A", "10-08266-002").
  const cleanQ = product.searchQuery
    .split(/\s+/)
    .filter((w) => !/[\/]/.test(w) && !/^(?=.*\d)(?=.*[A-Z])[A-Z0-9-]{5,}$/.test(w) && !/^\d[\d-]{5,}$/.test(w))
    .join(" ")
    .trim();
  const queries = [...new Set([product.searchQuery, cleanQ].filter((q) => q && q.length > 2))];
  const akLists = await Promise.all(
    queries.map(async (q) => {
      const u = `https://www.akakce.com/arama/?q=${encodeURIComponent(q)}`;
      const src = addSource(u, "Fiyat karşılaştırma araması");
      const r = await scrape(u, 30000);
      finish(src, r);
      return r.ok ? akakceResults(r.body) : [];
    }),
  );
  const akList = [...new Map(akLists.flat().map((x) => [x.url, x])).values()].slice(0, 14);
  let google: { title: string; link: string }[] = [];
  const RETAIL = /trendyol|hepsiburada|amazon\.com\.tr|n11\.com|teknosa|mediamarkt|vatanbilgisayar|petlebi|kitapyurdu|dr\.com\.tr|idefix|decathlon|toyzzshop|arzum|boyner|koctas|carrefoursa|migros|gratis|watsons|rossmann|pttavm|ciceksepeti/;
  const googleFallback = async () => {
    const inputHost = new URL(kit.inputUrl).hostname;
    return (await googleSearch(`${product.searchQuery} fiyat`)).filter((g) => g.link && RETAIL.test(g.link) && !g.link.includes(inputHost));
  };
  if (akList.length === 0) {
    log("Akakçe sonuç vermedi; Google araması (Scrape.do) deneniyor", "warn");
    const inputHost = new URL(kit.inputUrl).hostname;
    void inputHost;
    google = await googleFallback();
  }
  kit.phase = "analyse";
  const choice = await wiro<{ akakceIndex: number | null; akakceMatch: MatchLevel | "none"; reviewUrls: string[]; googleUrls: string[]; reason: string }>(
    "kaynak seçimi",
    CHOOSE_SYSTEM,
    `Ürün: ${JSON.stringify({ name: product.name, brand: product.brand, model: product.model, gtin: product.gtin })}\n` +
      `Akakçe sonuçları:\n${akList.map((r, i) => `[${i}] ${r.title} — ${r.url}`).join("\n") || "(yok)"}\n` +
      `Yorum/soru-cevap adayları:\n${reviewCands.map((c) => `${c.kind}: ${c.url}`).join("\n") || "(yok)"}\n` +
      `Google sonuçları:\n${google.map((g) => `${g.title} — ${g.link}`).join("\n") || "(verilmedi)"}`,
    1500,
  );
  if (choice.reason) log(`Kaynak kararı: ${choice.reason}`);

  // ── 5. Fetch chosen sources in parallel ──────────────────────────────────
  const akPick = choice.akakceIndex != null && choice.akakceMatch !== "none" ? akList[choice.akakceIndex] : undefined;
  const reviewUrls = (choice.reviewUrls ?? []).filter((u) => reviewCands.some((c) => c.url === u)).slice(0, 2);
  let googleUrls = (choice.googleUrls ?? []).filter((u) => google.some((g) => g.link === u)).slice(0, 3);
  if (!akPick && googleUrls.length === 0) {
    log("Akakçe’de aynı ürün yok; Google (Scrape.do) ile mağaza sayfaları aranıyor", "warn");
    if (!google.length) google = await googleFallback();
    const seenHosts = new Set<string>();
    googleUrls = google
      .map((g) => g.link)
      .filter((u) => {
        const h = new URL(u).hostname;
        if (seenHosts.has(h)) return false;
        seenHosts.add(h);
        return true;
      })
      .slice(0, 3);
  }

  const offersTask = (async () => {
    const pages: { src: Source; r: ScrapeResult; match: MatchLevel }[] = [];
    const jobs: Promise<void>[] = [];
    if (akPick) {
      const s = addSource(akPick.url, "Satıcı fiyat ve stokları");
      jobs.push(scrape(akPick.url, 40000).then((r) => { finish(s, r); if (r.ok) pages.push({ src: s, r, match: choice.akakceMatch as MatchLevel }); }));
    }
    for (const u of googleUrls) {
      const s = addSource(u, "Rakip mağaza ürün sayfası");
      jobs.push(scrape(u, 40000).then((r) => { finish(s, r); if (r.ok) pages.push({ src: s, r, match: "model" }); }));
    }
    await Promise.all(jobs);
    if (!pages.length) {
      log("Rakip fiyatı bulunamadı", "warn");
      return;
    }
    const body = pages
      .map((p) => `### Kaynak ${p.src.id} (${p.src.site}, varsayılan eşleşme: ${p.match})\n${p.src.site === "Akakçe" ? htmlToText(p.r.body, 10000) : htmlToText(p.r.body, 5000)}`)
      .join("\n\n");
    const out = await wiro<{ offers: { site: string; seller: string | null; price: number; shipping: number; inStock: boolean; match: MatchLevel; isOurs: boolean; note: string | null; sourceId?: string }[] }>(
      "satıcı teklifleri çıkarılıyor",
      OFFERS_SYSTEM + `\nHer teklif için "sourceId" alanına teklifin okunduğu kaynak kimliğini yaz (ör. "S3").`,
      `Bizim mağazamız: ${product.site}\nBizim ürün: ${product.name} (model: ${product.model ?? "-"}, gtin: ${product.gtin ?? "-"})\n\n${body}`,
      3500,
    );
    const ourHost = product.site.toLowerCase().split(" ")[0];
    kit.offers = (out.offers ?? [])
      .filter((o) => !o.isOurs && !o.site.toLowerCase().includes(ourHost) && Number.isFinite(o.price) && o.price > 0)
      .map((o): KitOffer => {
        const src = pages.find((p) => p.src.id === o.sourceId) ?? pages[0];
        return {
          site: o.site, seller: o.seller ?? undefined, price: o.price, shipping: o.shipping || 0, inStock: !!o.inStock,
          match: (["gtin", "model", "name"].includes(o.match) ? o.match : src.match) as MatchLevel,
          url: src.r.url, sourceUrl: src.r.url, scrapedAt: src.r.fetchedAt, note: o.note ?? undefined,
        };
      });
    log(`${kit.offers.length} satıcı teklifi bulundu`, kit.offers.length ? "ok" : "warn");
  })();

  const voiceTask = (async () => {
    const texts: { sid: string; text: string }[] = inputReviews.map((t) => ({ sid: inputSrc.id, text: t }));
    if (inputReviews.length === 0 && !isJson) {
      // fall back to page text near reviews
      const idx = pageText.search(/yorum|değerlendirme|soru/i);
      if (idx >= 0) texts.push({ sid: inputSrc.id, text: pageText.slice(idx, idx + 4000) });
    }
    if (isJson && inputReviews.length < 3) texts.push({ sid: inputSrc.id, text: pageText.slice(0, 6000) });
    await Promise.all(
      reviewUrls.map(async (u) => {
        const kind = reviewCands.find((c) => c.url === u)?.kind === "qa" ? "Soru-cevap" : "Yorumlar";
        const s = addSource(u, kind);
        const r = await scrape(u, 40000);
        finish(s, r);
        if (!r.ok) return;
        const emb = embeddedTexts(r.body, 60);
        if (emb.length) emb.forEach((t) => texts.push({ sid: s.id, text: t }));
        else texts.push({ sid: s.id, text: htmlToText(r.body, 6000) });
      }),
    );
    if (!texts.length) {
      kit.voice = { praise: [], complaints: [], questions: [], giveUp: [], accessibility: [], sampleSize: 0 };
      log("Yorum ya da soru-cevap bulunamadı", "warn");
      return;
    }
    let budget = 16000;
    const lines: string[] = [];
    for (const t of texts) {
      const line = `[${t.sid}] ${stripPII(t.text).slice(0, 700)}`;
      if (budget - line.length < 0) break;
      budget -= line.length;
      lines.push(line);
    }
    type RawInsight = { text: string; sources: string[] };
    const v = await wiro<{ praise: RawInsight[]; complaints: RawInsight[]; questions: RawInsight[]; giveUp: RawInsight[]; accessibility: RawInsight[] }>(
      "müşteri sesi analizi",
      VOICE_SYSTEM,
      `Ürün: ${product.name}\nKaynak kimlikleri: ${kit.sources.map((s) => `${s.id}=${s.site} ${s.purpose}`).join("; ")}\n\nMetinler:\n${lines.join("\n")}`,
      3000,
    );
    const map = (arr: RawInsight[] | undefined, n: number): Insight[] =>
      (arr ?? []).slice(0, n).map((x) => ({
        text: x.text,
        sources: [...new Set((x.sources ?? []).map((sidv) => kit.sources.find((s) => s.id === sidv)?.url).filter(Boolean) as string[])],
      })).map((x) => ({ ...x, sources: x.sources.length ? x.sources : [kit.inputUrl] }));
    kit.voice = {
      praise: map(v.praise, 3), complaints: map(v.complaints, 3), questions: map(v.questions, 5),
      giveUp: map(v.giveUp, 3), accessibility: map(v.accessibility, 4), sampleSize: lines.length,
    };
    emit(kit);
  })();

  await Promise.all([offersTask.catch((e) => log(`Teklif analizi: ${(e as Error).message}`, "warn")), voiceTask.catch((e) => log(`Müşteri sesi: ${(e as Error).message}`, "warn")), newsTask]);

  // ── 6. Copy (Wiro ⑤) ─────────────────────────────────────────────────────
  kit.phase = "content";
  try {
    const voice = kit.voice;
    const c = await wiro<{ title: string; short: string; plain: string; faq: { q: string; a: string } }>(
      "ürün sayfası metni yazılıyor",
      COPY_SYSTEM,
      `Ürün: ${product.name}\nMarka: ${product.brand ?? "-"}\nDoğrulanmış özellikler: ${product.keyFeatures.join("; ") || "-"}\nGaranti: ${product.warranty ?? "-"}\n` +
        `Övülenler: ${voice?.praise.map((x) => x.text).join("; ") || "-"}\nŞikâyetler: ${voice?.complaints.map((x) => x.text).join("; ") || "-"}\n` +
        `Sorular: ${voice?.questions.map((x) => x.text).join("; ") || "-"}`,
      2000,
    );
    kit.copy = { ...c, sources: [...new Set([kit.inputUrl, ...(voice ? [...voice.praise, ...voice.questions].flatMap((x) => x.sources) : [])])] };
    emit(kit);
  } catch (e) {
    log(`Metin yazımı: ${(e as Error).message}`, "warn");
  }

  // ── 6b. Notebook: ethos / pathos / logos beats from the evidence (Wiro) + one image per beat (fal) ─
  await media; // pathos scene + main video first (fast path)
  await beatsTrack(kit, product, log, wiro).catch((e) => log(`Hikâye defteri: ${(e as Error).message}`, "warn"));

  // ── 7. Wrap up ───────────────────────────────────────────────────────────
  const okCount = kit.sources.filter((s) => s.status === "ok").length;
  if (okCount < 2) kit.warnings.push("Yalnızca 1 kaynaktan veri alındı; fiyat önerisi düşük güvenlidir.");
  kit.status = "done";
  kit.phase = kit.media.video && !kit.media.video.url ? "video" : "content";
  log(`Satış Kiti hazır (${((Date.now() - t0) / 1000).toFixed(0)} sn · ${okCount} canlı kaynak · ${kit.wiro.calls} Wiro çağrısı)`, "ok");
  return kit;
}

async function mediaTrack(
  kit: Kit,
  product: Product,
  log: (m: string, l?: "info" | "ok" | "warn") => void,
  wiro: <T>(label: string, system: string, user: string, maxTokens?: number) => Promise<T>,
) {
  const n = kit.media.nodes;
  if (!product.images.length) {
    n.story = n.scene = n.detail = n.video = n.captions = "failed";
    throw new Error("Ürün fotoğrafı bulunamadı; görsel üretilemedi");
  }
  n.story = "running";
  const sb = await wiro<{ story: { title: string; text: string }[]; scenePrompt: string; sceneAlt: string; motionPrompt: string; captions: { start: number; end: number; text: string }[] }>(
    "video hikâyesi yazılıyor",
    STORY_SYSTEM,
    `Ürün: ${product.name}\nMarka: ${product.brand ?? "-"}\nKategori: ${product.category ?? "-"}\nDoğrulanmış özellikler: ${product.keyFeatures.join("; ") || "-"}\nGerçek fotoğraf sayısı: ${product.images.length}`,
    2000,
  );
  kit.media.story = sb.story?.slice(0, 2);
  kit.media.scenePrompt = sb.scenePrompt;
  kit.media.sceneAlt = sb.sceneAlt;
  kit.media.captions = (sb.captions ?? []).slice(0, 3).map((c) => ({ start: Math.max(0, +c.start || 0), end: Math.min(6, +c.end || 6), text: c.text }));
  n.story = "done";
  n.captions = kit.media.captions.length ? "done" : "failed";
  n.scene = "running";
  n.detail = "running";
  log("fal · kullanım sahnesi üretiliyor (gerçek fotoğraftan)");

  const [src, second] = await Promise.all([
    rehost(product.images[0], product.url),
    product.images[1] ? rehost(product.images[1], product.url) : Promise.resolve(null),
  ]);
  kit.media.detailUrl = second ?? src;
  kit.media.detailIsReal = !!second;
  n.detail = "done";
  try {
    kit.media.sceneUrl = await editScene(src, sb.scenePrompt);
    n.scene = "done";
    log("fal · kullanım sahnesi hazır", "ok");
  } catch (e) {
    n.scene = "failed";
    n.video = "failed";
    throw new Error(`Sahne görseli üretilemedi: ${(e as Error).message}`);
  }
  n.video = "running";
  try {
    // Fast single-image model on the main path (≈30–60 s); the detail shot stays a real photo in the notebook.
    const job = await submitVideo(kit.media.sceneUrl, null, sb.motionPrompt);
    kit.media.video = { ...job, status: "IN_QUEUE" };
    log("fal · 6 sn video kuyruğa alındı", "ok");
  } catch (e) {
    n.video = "failed";
    kit.media.video = undefined;
    throw new Error(`Video başlatılamadı: ${(e as Error).message}`);
  }
}

async function beatsTrack(
  kit: Kit,
  product: Product,
  log: (m: string, l?: "info" | "ok" | "warn") => void,
  wiro: <T>(label: string, system: string, user: string, maxTokens?: number) => Promise<T>,
) {
  if (!product.images.length) return;
  const r = computePricing({ ...DEFAULTS, p0: product.price ?? 0, offers: kit.offers, advantages: product.advantages });
  const v = kit.voice;
  const ids = kit.sources.map((s) => `${s.id}=${s.site} ${s.purpose}`).join("; ");
  const facts = [
    `Ürün: ${product.name} · Marka: ${product.brand ?? "-"} · Garanti: ${product.warranty ?? "-"}`,
    `Puan: ${product.rating ?? "-"} · Değerlendirme sayısı: ${product.reviewCount ?? "-"} (S1)`,
    `Doğrulanmış özellikler (S1): ${product.keyFeatures.join("; ") || "-"}`,
    r.stats
      ? `Fiyat konumu: bizim ${product.price} TL; stoktaki rakipler en düşük ${Math.round(r.stats.min)} TL, medyan ${Math.round(r.stats.p50)} TL, en yüksek ${Math.round(r.stats.max)} TL; ${r.cheaperOutOfStock.length} daha ucuz rakip stokta yok (${kit.offers[0]?.sourceUrl ? kit.sources.find((s) => s.url === kit.offers[0].sourceUrl)?.id ?? "" : ""})`
      : "Fiyat konumu: rakip verisi yok",
    `Övülenler: ${v?.praise.map((x) => `${x.text} (${x.sources.map((u) => kit.sources.find((s) => s.url === u)?.id).filter(Boolean).join(",")})`).join("; ") || "-"}`,
    `Sorular: ${v?.questions.map((x) => x.text).join("; ") || "-"}`,
  ].join("\n");
  const out = await wiro<{ beats: { appeal: Appeal; title: string; text: string; evidence: string; sources: string[]; imagePrompt: string; alt: string; caption: string }[] }>(
    "ethos · pathos · logos hikâyesi",
    BEATS_SYSTEM,
    `Kaynak kimlikleri: ${ids}\n\n${facts}`,
    2500,
  );
  const order: Appeal[] = ["pathos", "logos", "ethos"];
  const raw = order.map((a) => (out.beats ?? []).find((b) => b.appeal === a)).filter(Boolean) as typeof out.beats;
  if (!raw.length) return;
  const toUrls = (sids: string[]) => [...new Set((sids ?? []).map((x) => kit.sources.find((s) => s.id === x)?.url).filter(Boolean) as string[])];
  kit.media.beats = raw.map((b): Beat => ({
    appeal: b.appeal, title: b.title, text: b.text, evidence: b.evidence, sources: toUrls(b.sources), alt: b.alt,
    state: b.appeal === "pathos" && kit.media.sceneUrl ? "done" : "running",
    imageUrl: b.appeal === "pathos" ? kit.media.sceneUrl : undefined,
  }));
  // captions follow the three beats (2 s each) over the 6 s video
  kit.media.captions = raw.slice(0, 3).map((b, i) => ({ start: i * 2, end: i * 2 + 2, text: b.caption }));
  log("Wiro · üç vuruşlu hikâye hazır (ethos · pathos · logos)", "ok");
  const src = await rehost(product.images[0], product.url);
  await Promise.all(
    kit.media.beats.map(async (beat, i) => {
      if (beat.state === "done") return;
      try {
        beat.imageUrl = await editScene(src, raw[i].imagePrompt);
        beat.state = "done";
      } catch {
        beat.state = "failed";
      }
    }),
  );
  log("fal · hikâye görselleri hazır", "ok");
}
