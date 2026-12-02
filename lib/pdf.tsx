import "server-only";
import React from "react";
import path from "path";
import { Document, Font, Image, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { computePricing, DEFAULTS, CONF, effective } from "./pricing";
import type { Insight, Kit } from "./types";

let fontsReady = false;
/** Fonts from local files (works behind any proxy/tunnel; no network fetch). */
export function registerFonts() {
  if (fontsReady) return;
  const dir = path.join(process.cwd(), "public", "fonts");
  Font.register({ family: "Inter", fonts: [{ src: path.join(dir, "Inter-Regular.woff") }, { src: path.join(dir, "Inter-Bold.woff"), fontWeight: 700 }] });
  Font.register({ family: "Playfair", src: path.join(dir, "Playfair-Bold.woff"), fontWeight: 700 });
  Font.registerHyphenationCallback((w) => [w]);
  fontsReady = true;
}

const C = { navy: "#0F172A", navy2: "#1E3A8A", brass: "#8A6E1E", brassLight: "#D4B567", page: "#FAF8F4", muted: "#475569", border: "#E2E8F0", teal: "#0F766E", brick: "#B91C1C" };
const s = StyleSheet.create({
  page: { fontFamily: "Inter", fontSize: 10, color: C.navy, padding: 36, backgroundColor: "#FFFFFF", lineHeight: 1.45 },
  h1: { fontWeight: 700, fontSize: 22, lineHeight: 1.25, marginBottom: 8 },
  h2: { fontWeight: 700, fontSize: 15, marginTop: 14, marginBottom: 6, color: C.navy },
  label: { fontSize: 8, color: C.muted, textTransform: "uppercase", letterSpacing: 1 },
  muted: { color: C.muted },
  panel: { backgroundColor: C.navy, color: "#FFFFFF", padding: 14, borderRadius: 6, marginBottom: 8 },
  bigPrice: { fontWeight: 700, fontSize: 26, lineHeight: 1.25, color: C.brassLight, marginVertical: 4 },
  row: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: C.border, paddingVertical: 4 },
  cell: { flex: 1 },
  li: { flexDirection: "row", marginBottom: 3 },
  link: { color: C.navy2, textDecoration: "none", fontSize: 8 },
  chip: { fontSize: 8, color: C.navy2 },
  footer: { position: "absolute", bottom: 20, left: 36, right: 36, fontSize: 7, color: C.muted, flexDirection: "row", justifyContent: "space-between" },
});

const tl = (n: number | null | undefined) => (n == null ? "—" : new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 }).format(Math.round(n)) + " TL");
const pct = (n: number | null) => (n == null ? "—" : `${n >= 0 ? "+" : "−"}%${new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1 }).format(Math.abs(n) * 100)}`);

function Insights({ title, items, refs }: { title: string; items: Insight[]; refs: (u: string) => number }) {
  if (!items.length) return null;
  return (
    <View wrap={false} style={{ marginBottom: 6 }}>
      <Text style={{ fontWeight: 700, marginBottom: 2 }}>{title}</Text>
      {items.map((x, i) => (
        <View key={i} style={s.li}>
          <Text>• {x.text} </Text>
          {x.sources.map((u) => (
            <Link key={u} src={u} style={s.chip}>[{refs(u)}] </Link>
          ))}
        </View>
      ))}
    </View>
  );
}

export function KitPdf({ kit, kitUrl }: { kit: Kit; kitUrl: string }) {
  const p = kit.product!;
  const r = computePricing({ ...DEFAULTS, p0: p.price ?? 0, offers: kit.offers, advantages: p.advantages });
  const allUrls = kit.sources.map((x) => x.url);
  const refs = (u: string) => {
    const i = allUrls.indexOf(u);
    return i >= 0 ? i + 1 : allUrls.push(u);
  };
  const videoUrl = kit.media.video?.url;
  const date = new Date(kit.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" });
  const footer = (
    <View style={s.footer} fixed>
      <Text>Hoelia · Satış Kiti · {date}</Text>
      <Text render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  );
  const v = kit.voice;
  return (
    <Document title={`Satış Kiti — ${p.name}`} author="Hoelia" language="tr">
      <Page size="A4" style={s.page}>
        <View style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
          <Image src={path.join(process.cwd(), "public", "logo.jpg")} style={{ width: 26, height: 26, borderRadius: 5, marginRight: 8 }} />
          <Text style={{ fontWeight: 700, fontSize: 13 }}>Hoelia</Text>
        </View>
        <Text style={s.label}>Satış Kiti · {p.site}</Text>
        <Text style={s.h1}>{p.name}</Text>
        <Text style={s.muted}>{[p.brand, p.model].filter(Boolean).join(" · ")} · Bizim fiyat {tl(p.price)} · {date}</Text>
        {kit.media.sceneUrl ? (
          <Link src={videoUrl ?? kitUrl}>
            <Image src={kit.media.sceneUrl} style={{ width: "100%", height: 300, objectFit: "cover", marginTop: 12, borderRadius: 6 }} />
          </Link>
        ) : null}
        <Text style={{ fontSize: 9, marginTop: 6 }}>
          Ürün videosu (6 sn): <Link src={videoUrl ?? kitUrl} style={s.link}>{videoUrl ? "Videoyu izle" : "Video panelde hazırlanıyor — kiti aç"}</Link>
        </Text>
        {kit.media.sceneAlt ? <Text style={[s.muted, { fontSize: 8, marginTop: 2 }]}>Alt metin: {kit.media.sceneAlt}</Text> : null}
        <Text style={{ fontSize: 9, marginTop: 4 }}>
          Canlı kit: <Link src={kitUrl} style={s.link}>{kitUrl}</Link>
        </Text>

        <Text style={s.h2}>Pazar kartı</Text>
        <View style={s.panel}>
          <Text style={[s.label, { color: "#CBD5E1" }]}>Önerilen fiyat · insan onayı gerekir</Text>
          <Text style={s.bigPrice}>{r.final != null ? tl(r.final) : r.notCompetitive ? "Rekabetçi değil" : "Hesaplanamadı"}</Text>
          <Text style={{ fontSize: 9, marginTop: 4 }}>{r.sentence}</Text>
        </View>
        {r.stats ? (
          <Text style={{ fontSize: 9 }}>
            Stoktaki rakipler: en düşük {tl(r.stats.min)} · P25 {tl(r.stats.p25)} · medyan {tl(r.stats.p50)} · P75 {tl(r.stats.p75)} · en yüksek {tl(r.stats.max)} · konum {pct(r.PI)} (medyana göre)
          </Text>
        ) : null}
        <Text style={{ fontSize: 9, marginTop: 2 }}>
          {r.bertrand ? "Fiyat baskısı (Bertrand): en ucuz stoktaki rakipten %3+ pahalı ve farklılaşma avantajı yok. " : ""}
          {r.cheaperOutOfStock.length ? `Edgeworth: ${r.cheaperOutOfStock.length} daha ucuz rakip stokta yok.` : ""}
        </Text>
        <View style={{ marginTop: 6 }}>
          <View style={[s.row, { borderBottomColor: C.navy }]}>
            <Text style={[s.cell, { fontWeight: 700 }]}>Satıcı</Text>
            <Text style={[s.cell, { fontWeight: 700 }]}>Fiyat + kargo</Text>
            <Text style={[s.cell, { fontWeight: 700 }]}>Stok</Text>
            <Text style={[s.cell, { fontWeight: 700 }]}>Eşleşme</Text>
          </View>
          {kit.offers.slice(0, 14).map((o, i) => (
            <View key={i} style={[s.row, CONF[o.match] < 0.8 ? { opacity: 0.5 } : {}]} wrap={false}>
              <Text style={s.cell}>{o.site}{o.seller ? ` · ${o.seller}` : ""}</Text>
              <Text style={s.cell}>{tl(effective(o))}</Text>
              <Text style={[s.cell, { color: o.inStock ? C.teal : C.brick }]}>{o.inStock ? "Stokta" : "Stokta yok"}</Text>
              <Link src={o.sourceUrl} style={[s.cell, s.link]}>{o.match === "gtin" ? "Barkod" : o.match === "model" ? "Model" : "İsim (düşük güven)"} [{refs(o.sourceUrl)}]</Link>
            </View>
          ))}
        </View>
        <Text style={[s.muted, { fontSize: 7, marginTop: 6 }]}>
          Öneri yalnızca karar desteğidir; fiyat değişikliği insan onayıyla yapılır. Belirli bir satıcıyı hedefleyen otomatik kural kurulmaz. Formüller: docs/pricing-engine-formulas.md (v1 §1–5, §7). Komisyon üzerindeki KDV v1’de ihmal edilmiştir.
        </Text>
        {kit.news ? (
          <View wrap={false} style={{ marginTop: 10 }}>
            <Text style={s.h2}>Haber sinyalleri</Text>
            <Text style={{ fontSize: 9, marginBottom: 4 }}>Fiyat bağlamı: {kit.news.takeaway}</Text>
            {(kit.news.ideas ?? []).map((idea, i) => (
              <Text key={`i${i}`} style={{ fontSize: 9 }}>→ Fikir ({idea.type}): {idea.title} — {idea.action}</Text>
            ))}
            {kit.news.items.map((n, i) => (
              <View key={i} style={s.li}>
                <Text style={{ fontSize: 9 }}>
                  • [{n.impact === "up" ? "yukarı baskı" : n.impact === "down" ? "aşağı baskı" : "nötr"}] {n.summary} ({n.source}){" "}
                </Text>
                <Link src={n.url} style={s.chip}>[{refs(n.url)}]</Link>
              </View>
            ))}
          </View>
        ) : null}
        {footer}
      </Page>

      <Page size="A4" style={s.page}>
        <Text style={s.h2}>Müşteri sesi</Text>
        {v && v.sampleSize > 0 ? (
          <View>
            <Text style={[s.muted, { fontSize: 8, marginBottom: 4 }]}>{v.sampleSize} yorum/soru-cevap parçası analiz edildi (yorumcu adları alınmadı).</Text>
            <Insights title="En çok övülen 3 özellik" items={v.praise} refs={refs} />
            <Insights title="En çok şikâyet edilen 3 konu" items={v.complaints} refs={refs} />
            <Insights title="Satın almadan önce en çok sorulanlar" items={v.questions} refs={refs} />
            <Insights title="Neden vazgeçiyorlar" items={v.giveUp} refs={refs} />
            <Insights title="Erişilebilirlik sinyalleri" items={v.accessibility} refs={refs} />
          </View>
        ) : (
          <Text style={s.muted}>Bu üründe yorum bulunamadı.</Text>
        )}

        <Text style={s.h2}>Ürün sayfası metni</Text>
        {kit.copy ? (
          <View>
            <Text style={s.label}>Başlık</Text>
            <Text style={{ fontWeight: 700, marginBottom: 4 }}>{kit.copy.title}</Text>
            <Text style={s.label}>Kısa açıklama</Text>
            <Text style={{ marginBottom: 4 }}>{kit.copy.short}</Text>
            <Text style={s.label}>Sade dil</Text>
            <Text style={{ marginBottom: 4 }}>{kit.copy.plain}</Text>
            <Text style={s.label}>En sık sorulan soru</Text>
            <Text style={{ fontWeight: 700 }}>{kit.copy.faq.q}</Text>
            <Text>{kit.copy.faq.a}</Text>
          </View>
        ) : (
          <Text style={s.muted}>Metin üretilemedi.</Text>
        )}

        {kit.media.beats?.length ? (
          <View wrap={false}>
            <Text style={s.h2}>Hikâye: Pathos · Logos · Ethos</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {kit.media.beats.map((b, i) => (
                <View key={i} style={{ flex: 1, borderWidth: 1, borderColor: C.border, borderRadius: 6, padding: 6 }}>
                  {b.imageUrl ? <Image src={b.imageUrl} style={{ width: "100%", height: 110, objectFit: "cover", borderRadius: 4, marginBottom: 4 }} /> : null}
                  <Text style={[s.label, { color: C.brass }]}>{b.appeal === "pathos" ? "Pathos · Duygu" : b.appeal === "logos" ? "Logos · Mantık" : "Ethos · Güven"}</Text>
                  <Text style={{ fontWeight: 700, fontSize: 9 }}>{b.title}</Text>
                  <Text style={{ fontSize: 8 }}>{b.text}</Text>
                  <Text style={{ fontSize: 7, color: C.muted, marginTop: 2 }}>
                    Dayanak: {b.evidence} {b.sources.map((u) => `[${refs(u)}]`).join(" ")}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <Text style={s.h2}>Kaynak izi</Text>
        {allUrls.map((u, i) => {
          const src = kit.sources.find((x) => x.url === u);
          return (
            <View key={u} style={s.li} wrap={false}>
              <Text style={{ width: 22 }}>[{i + 1}]</Text>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 9 }}>
                  {src ? `${src.site} · ${src.purpose} · ${src.status === "ok" ? "alındı" : `yanıt vermedi (${src.error ?? ""})`}${src.fetchedAt ? ` · ${new Date(src.fetchedAt).toLocaleTimeString("tr-TR")}` : ""}` : "Kaynak"}
                </Text>
                <Link src={u} style={s.link}>{u.length > 110 ? u.slice(0, 110) + "…" : u}</Link>
              </View>
            </View>
          );
        })}
        {footer}
      </Page>
    </Document>
  );
}
