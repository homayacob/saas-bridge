"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, ExternalLink, KeyRound, Loader2, XCircle } from "lucide-react";

type Check = { ok: boolean; detail: string };
type Result = { scrapedo: Check; wiro: Check; fal: Check };

const FIELDS = [
  { key: "SCRAPEDO_TOKEN", label: "Scrape.do token", help: "https://dashboard.scrape.do/", where: "Scrape.do paneli → API Token", check: "scrapedo" },
  { key: "WIRO_API_KEY", label: "Wiro API key", help: "https://wiro.ai/panel/project", where: "Wiro paneli → Projects → proje → API Key", check: "wiro" },
  { key: "WIRO_API_SECRET", label: "Wiro API secret (varsa)", help: "https://wiro.ai/panel/project", where: "Sadece projede 'secret' verildiyse; yoksa boş bırakın", check: null },
  { key: "FAL_KEY", label: "fal key", help: "https://fal.ai/dashboard/keys", where: "fal paneli → Keys → Add key", check: "fal" },
] as const;

export default function SetupPage() {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [have, setHave] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/setup").then((r) => r.json()).then((j) => setHave(j.status ?? {})).catch(() => {});
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setRes(null);
    try {
      const r = await fetch("/api/setup", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vals) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error ?? `HTTP ${r.status}`);
      setRes(j);
      setVals({});
      const s = await fetch("/api/setup").then((x) => x.json());
      setHave(s.status ?? {});
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh bg-page px-4 py-10">
      <div className="mx-auto max-w-xl">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Yerel kurulum</p>
        <h1 className="mt-2 font-display text-3xl text-navy">API anahtarları</h1>
        <p className="mt-2 text-sm text-muted">
          Anahtarları buraya yapıştırın ve Kaydet’e basın. Yalnızca bu bilgisayardaki <code>.env.local</code> dosyasına yazılır; her biri hemen canlı test edilir.
        </p>
        <form onSubmit={save} className="mt-6 space-y-5 rounded-2xl border border-line bg-white p-5 shadow-sm">
          {FIELDS.map((f) => {
            const c = f.check && res ? res[f.check] : null;
            return (
              <div key={f.key}>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor={f.key} className="text-sm font-semibold text-navy">
                    {f.label}
                  </label>
                  {have[f.key] ? <span className="text-xs text-teal">kayıtlı</span> : <span className="text-xs text-muted">boş</span>}
                </div>
                <input
                  id={f.key}
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={vals[f.key] ?? ""}
                  onChange={(e) => setVals((v) => ({ ...v, [f.key]: e.target.value }))}
                  placeholder={have[f.key] ? "Değiştirmek için yeni değer girin" : "Yapıştırın"}
                  className="mt-1 h-11 w-full rounded-lg border border-line bg-white px-3 text-sm text-navy outline-none focus-visible:ring-2 focus-visible:ring-navy-2"
                />
                <a href={f.help} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs text-navy-2 underline-offset-2 hover:underline">
                  {f.where} <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
                {c && (
                  <p className={`mt-1 flex items-center gap-1 text-xs ${c.ok ? "text-teal" : "text-brick"}`}>
                    {c.ok ? <CheckCircle2 className="h-4 w-4" aria-hidden /> : <XCircle className="h-4 w-4" aria-hidden />}
                    {c.ok ? "Çalışıyor" : "Çalışmıyor"} · {c.detail}
                  </p>
                )}
              </div>
            );
          })}
          <button
            type="submit"
            disabled={busy}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brass font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
          >
            {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <KeyRound className="h-5 w-5" aria-hidden />}
            {busy ? "Kaydediliyor ve test ediliyor…" : "Kaydet ve test et"}
          </button>
          {err && <p className="text-sm text-brick">{err}</p>}
          {res && res.scrapedo.ok && res.wiro.ok && res.fal.ok && (
            <p className="rounded-lg bg-teal/10 p-3 text-sm text-teal">Üç anahtar da çalışıyor. Bu sekmeyi kapatabilirsiniz.</p>
          )}
        </form>
      </div>
    </main>
  );
}
