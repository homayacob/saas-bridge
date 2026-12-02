# Buildathon '26 (Hazırız): strategy and decisions log

Last updated: 2 Dec 2026. Team Hazırız (team 09/23). Case: "Sinyalden Satışa". Code freeze 16:30, live demo 17:00.

## 1. Decisions

| # | Decision | Status |
|---|---|---|
| D1 | Business model: B2B SaaS. B2C is out of scope; a "would-be seller" is in practice a small B2B seller | Decided |
| D2 | Primary user: category teams of mid-size online retailers in Türkiye (own site, third-party brands, ~1k–50k SKUs). Giants build in-house | Decided |
| D3 | Core differentiator: glass-box pricing engine (IO and microeconomics formulas, visible and tunable; autopilot for teams without analysts) plus evidence-linked customer voice and sales content | Decided |
| D4 | Media is mandatory but not the main story; it must be accurate and sourced, not "artistic" | Decided |
| D5 | Accessible media by default (alt text, captions, accessibility signals; voiceover optional). See `accessible-video-spec.md` | Proposed |
| D6 | Reinforcement learning, marketplace sellers, D2C brands and visibility (SEO) are roadmap only, one slide | Decided |

Note: the prep booklet ranked "brand e-commerce team" first. Category teams were chosen because all 15 test links are retailer or marketplace pages (15/15 natural fit vs 2/15 for D2C), Porter scores favour it, and the jury leans B2B. The multi-channel brand persona stays as phase 2.

## 2. Why category teams
- All 15 test links are retailer or marketplace product pages; the category team owns exactly that page.
- Porter five forces (lower total is better): category team 15, D2C brand 18, marketplace seller 23. Weak spot: buyer power.
- Jury leans toward a B2B buyer with clear ROI; design and story also weigh.

## 3. Competitor map

| Group | Players | Gap we fill |
|---|---|---|
| Marketplace seller analytics | SatışAnaliz, NeSatılır, AnalyzerPRO | No visible pricing logic, no customer-voice analysis, no content |
| Store builders with built-in AI | ikas, ideasoft | No live competitor pricing engine; possible partner |
| Pricing software | Prisync, Pricefx, Competera, Price2Spy | Price only; no customer voice or content; not TR mid-market |
| AI content for sellers | Onlinemanken, Denersen, Pazarop, KolayYükle, Sopyo | Content without market evidence or pricing |
| Generic AI and manual work | ChatGPT, agencies, Excel | No live data, no sources |

Positioning: "Others show data or make content. We give the decision, and we show the formula behind it."

## 4. Data sources per question

| Need | Sources | Method |
|---|---|---|
| Product identity | Input page schema.org Product (GTIN, model, brand, price, availability, image) | Scrape.do with JS render; parse JSON-LD first |
| Other sellers' price and stock | Akakçe, Cimri, Epey; Google Search via Scrape.do; Amazon.com.tr via Scrape.do Amazon plugin; direct retailer pages | Discover via comparison or search, then verify 2–3 store pages live |
| Praise and complaints | Reviews on Trendyol, Hepsiburada, Amazon.com.tr, specialist stores | Merge sources; strip reviewer names before the LLM (KVKK) |
| Pre-purchase questions | Q&A sections (Trendyol "Satıcıya Sor", Hepsiburada "Soru-Cevap", Amazon Q&A) | Required output: most asked questions |
| Why buyers give up | Şikayetvar complaints (stretch) | Answer to case question 2 |
| Media | Real product photo from the input page | fal image-edit (product unchanged), then image-to-video |

## 5. Requirements checklist (must all work)
Input link and optional name search; Wiro orchestrates (source choice, extraction, analysis, copy, media brief); Scrape.do live from 2+ sources (price, stock, reviews), no cache; fal image (≥1 usage scene from the real photo) and 5–8 s video, async with progress; Market card (prices, stock, range, position); Customer voice (top 3 praise, top 3 complaints, top questions); Source trail (link per insight); Product page copy (title, short description, answer to top question); public dashboard plus one-click PDF (video as cover image plus link); API keys server-side only; simple rate limit; no personal data; no invented features in media; repo built today; Drive upload to folder "Hazırız" by 16:30 (BILGI.txt, repo link and zip, Scrape.do sample outputs, Sales Kit PDFs, fal media, slides).

## 6. Top risks

| Risk | Mitigation |
|---|---|
| Wrong product match | GTIN or model code matching, confidence score, exclude low-confidence matches |
| A site blocks or times out on stage | 3–4 sources in parallel, per-source timeout, honest "source did not respond" |
| Slow video | Start fal job early; show image first |
| Fewer than 2 sources for some SKUs | Search fallback; say clearly how many sellers were found |
| Algorithmic pricing seen as collusion | Recommendations only, human approval, no seller-targeted rules, cost-anchored floor |
| Scope creep | Roadmap slide only |

## 7. Pitch lines
- TR: "Türkiye'deki orta ölçekli online perakendecilerin kategori ekipleri için bir B2B SaaS'ız: her ürün linkini dakikalar içinde kaynaklı bir Satış Kiti'ne ve şeffaf bir fiyat kararına çeviriyoruz."
- FA: «ما یک B2B SaaS برای تیم‌های کتگوری خرده‌فروشان آنلاین میان‌رده در ترکیه هستیم: هر لینک محصول را در چند دقیقه به یک کیت فروش مستند و یک تصمیم قیمت شفاف تبدیل می‌کنیم.»
