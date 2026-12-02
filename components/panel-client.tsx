"use client";

import Link from "next/link";
import { BadgeCheck, HeartHandshake, Save, ShieldCheck, Store, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { ADVANTAGE_KEYS, ADVANTAGE_LABELS } from "@/lib/pricing";
import { PANEL_DEFAULTS, loadPanel, savePanel, type PanelSettings } from "@/lib/panel-settings";
import { SiteFooter } from "./kit-view";
import { cn, formatPct } from "./format";

function Pct({
  id,
  label,
  hint,
  value,
  max,
  step,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold text-navy">{label}</label>
        <span className="tnum text-sm font-semibold text-brass">{formatPct(value, value * 100 % 1 ? 1 : 0)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="mt-1 h-11 w-full cursor-pointer accent-[#9a7b22]"
      />
      <p className="text-xs text-muted">{hint}</p>
    </div>
  );
}

export function PanelClient() {
  const [s, setS] = useState<PanelSettings>(PANEL_DEFAULTS);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadPanel();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from this browser's storage once
    if (saved) setS(saved);
  }, []);

  const set = <K extends keyof PanelSettings>(k: K, v: PanelSettings[K]) => setS((p) => ({ ...p, [k]: v }));

  const save = () => {
    const next = { ...s, savedAt: new Date().toISOString() };
    setS(next);
    setMsg(savePanel(next) ? "Kaydedildi. Fiyat motoru bu ayarları her kitte kullanacak." : "Bu tarayıcıda kaydedilemedi.");
    setTimeout(() => setMsg(null), 4000);
  };

  return (
    <>
      <header className="border-b border-line bg-page">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="font-display text-xl font-semibold text-navy">Hoelia</Link>
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-navy-2 hover:underline">Yeni kit</Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brass">Kişisel yönetim paneli</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-navy sm:text-4xl">Panelim</h1>
        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted">
          Bilgilerinizi bir kez girin; cam kutu fiyat motoru her kitte bu ayarlarla öneri yapar. Ayarlar yalnızca bu tarayıcıda saklanır.
        </p>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <form
            className="space-y-6 rounded-2xl border border-line bg-white p-5 sm:p-7"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <div>
              <label htmlFor="store" className="text-sm font-semibold text-navy">Mağaza / marka adı</label>
              <input
                id="store"
                value={s.storeName}
                onChange={(e) => set("storeName", e.target.value)}
                placeholder="ör. Ev Aletleri Kategorisi"
                className="mt-1 h-11 w-full rounded-lg border border-line bg-page px-3 text-ink"
              />
            </div>

            <fieldset>
              <legend className="text-sm font-semibold text-navy">Satıcı tipi</legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {([
                  ["company", "Şirket / kategori ekibi", "Aylık paket", Store],
                  ["individual", "Bireysel / küçük satıcı", "Şirket gerekmez · satış başına komisyon", UserRound],
                ] as const).map(([val, t, d, Icon]) => (
                  <label
                    key={val}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border p-3",
                      s.sellerType === val ? "border-brass bg-brass/10" : "border-line",
                    )}
                  >
                    <input
                      type="radio"
                      name="sellerType"
                      checked={s.sellerType === val}
                      onChange={() => set("sellerType", val)}
                      className="mt-1 h-4 w-4 accent-[#9a7b22]"
                    />
                    <span>
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-navy"><Icon aria-hidden size={15} /> {t}</span>
                      <span className="block text-xs text-muted">{d}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            <Pct id="k" label="Kanal komisyonu (k)" hint="Satış yaptığınız kanalın komisyonu. Kendi siteniz için %0." value={s.k} max={0.3} step={0.005} onChange={(n) => set("k", n)} />
            <Pct id="mmin" label="Minimum marj hedefi (m_min)" hint="Motor bu marjın altına inen bir fiyat önermez (maliyet girildiğinde)." value={s.mMin} max={0.4} step={0.01} onChange={(n) => set("mMin", n)} />
            <Pct id="vat" label="KDV (v)" hint="Varsayılan %20." value={s.v} max={0.2} step={0.01} onChange={(n) => set("v", n)} />

            <fieldset>
              <legend className="text-sm font-semibold text-navy">Avantajlarınız (fiyat primi δ)</legend>
              <div className="mt-2 grid gap-1 sm:grid-cols-2">
                {ADVANTAGE_KEYS.map((key) => (
                  <label key={key} className="flex min-h-11 items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      checked={s.advantages[key]}
                      onChange={(e) => set("advantages", { ...s.advantages, [key]: e.target.checked })}
                      className="h-5 w-5 accent-[#9a7b22]"
                    />
                    {ADVANTAGE_LABELS[key]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brass px-5 text-sm font-semibold text-white hover:bg-[#755d18]">
                <Save aria-hidden size={16} /> Kaydet
              </button>
              <p role="status" aria-live="polite" className="text-sm font-medium text-teal">{msg}</p>
            </div>
            <p className="flex items-start gap-2 text-xs text-muted">
              <ShieldCheck aria-hidden size={14} className="mt-0.5 shrink-0" />
              KVKK: kimlik, telefon veya adres istemiyoruz. Ayarlar sunucuya gönderilmez.
            </p>
          </form>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-navy bg-navy p-5 text-white sm:p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brass-light">İş modeli</p>
              <h2 className="mt-1 font-display text-2xl font-semibold">İki yol, tek motor</h2>
              <ol className="mt-4 space-y-3 text-sm leading-relaxed">
                <li className="rounded-xl bg-white/5 p-3">
                  <span className="font-semibold text-brass-light">1 · Paket (şirketler): </span>
                  Kategori ekipleri için aylık abonelik. Pazara giriş için bilerek uygun fiyatlı.
                </li>
                <li className="rounded-xl bg-white/5 p-3">
                  <span className="font-semibold text-brass-light">2 · Komisyon (küçük satıcılar): </span>
                  Şirket gerekmez, az bilgiyle hesap açılır. Sabit ücret yok; yalnızca satış olunca, pazaryerlerinden daha düşük bir komisyon.
                </li>
              </ol>
              <p className="mt-4 flex items-center gap-2 rounded-xl border border-brass-light/40 p-3 text-sm">
                <HeartHandshake aria-hidden size={18} className="shrink-0 text-brass-light" />
                Gelirimizin %1&apos;i hayır kurumlarına gider.
              </p>
            </div>
            <div className="rounded-2xl border border-line bg-white p-5 text-sm text-muted">
              <p className="flex items-center gap-2 font-semibold text-navy"><BadgeCheck aria-hidden size={16} /> Karar her zaman sizde</p>
              <p className="mt-1">Motor öneri verir; fiyatı otomatik değiştirmez. Formüller: <Link href="/formuller" className="text-navy-2 underline">Formüller</Link></p>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
