import Link from "next/link";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/kit-view";

export const metadata: Metadata = {
  title: "Formüller · Hoelia",
  description: "Cam kutu fiyat motorunun formülleri: pazar konumu, Bertrand, Edgeworth, farklılaştırma primi, maliyet tabanı ve öneri.",
};

const ROWS: { k: string; t: string; f: string; d: string }[] = [
  { k: "§1", t: "Pazar konumu", f: "S = { pᵢ + kargoᵢ : stokta, güven ≥ 0,8 } · PI = (p₀ − P50) / P50 · g = (p₀ − min S) / min S", d: "Yalnızca stoktaki ve yüksek güvenle eşleşen rakipler. P25/P50/P75 doğrusal enterpolasyonla." },
  { k: "§2", t: "Bertrand kontrolü", f: "g > %3 ve δ = 0 ⇒ fiyat baskısı", d: "Aynı barkodlu ürün neredeyse homojendir; alıcı en ucuza gider." },
  { k: "§3", t: "Edgeworth kontrolü", f: "ref = min(S) · stokta olmayan daha ucuz rakipler hariç", d: "Stoğu olmayan rakip talebi karşılayamaz; referans stoktaki en ucuz fiyattır." },
  { k: "§4", t: "Farklılaştırma primi", f: "δ = Σ wⱼ·aⱼ, üst sınır %5", d: "Ücretsiz kargo, hızlı teslimat, uzun garanti, yüksek satıcı puanı, taksit. Ağırlıklar sezgiseldir; ekip ayarlar." },
  { k: "§5", t: "Maliyet tabanı", f: "p_taban = (1 + v)(c + kargo) / ((1 − k)(1 − m_min))", d: "Maliyet girildiğinde. Komisyon üzerindeki KDV v1'de hesaba katılmaz." },
  { k: "§7", t: "Öneri", f: "sonuç = max(p_taban, min(ref·(1 + δ), P75))", d: "p_taban > P75 ise fiyat yerine “mevcut maliyetle rekabetçi değil” uyarısı." },
];

export default function Formulas() {
  return (
    <>
      <header className="border-b border-line bg-page">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-navy"><img src="/logo.jpg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />Hoelia</Link>
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-navy-2 hover:underline">Yeni kit</Link>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Yöntem</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-navy sm:text-4xl">Cam kutu fiyat motoru</h1>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Her öneri, aşağıdaki formüllerle ve canlı toplanan kaynaklarla hesaplanır. Teori: Endüstriyel Organizasyon (monopol, statik ve dinamik rekabet) ve Pindyck &amp; Rubinfeld, fiyat esnekliği.
        </p>
        <ol className="mt-8 space-y-3">
          {ROWS.map((r) => (
            <li key={r.k} className="rounded-2xl border border-line bg-white p-5">
              <p className="text-sm font-semibold text-navy">
                <span className="tnum mr-2 text-brass">{r.k}</span>
                {r.t}
              </p>
              <p className="mt-2 rounded-lg bg-mist px-3 py-2 font-mono text-[13px] text-ink">{r.f}</p>
              <p className="mt-2 text-sm text-muted">{r.d}</p>
            </li>
          ))}
        </ol>
        <div className="mt-6 rounded-2xl bg-navy p-5 text-sm leading-relaxed text-white/90">
          <p className="font-semibold text-white">Güvenlik kuralları</p>
          <p className="mt-1">
            Öneri yalnızca bir karar desteğidir; fiyat değişikliği insan onayı ile yapılır. Belirli bir satıcıyı hedefleyen otomatik kural kurulmaz (Rekabet Kurumu taahhütleri, 2024). Taban, kendi maliyetinize dayanır; her karar gerekçesiyle kaydedilir.
          </p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
