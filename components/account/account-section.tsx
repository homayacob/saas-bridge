"use client";

import Link from "next/link";
import { CircleCheck, Clock, LogOut, Plus, TriangleAlert } from "lucide-react";
import { useState } from "react";

export interface OwnKit {
  id: string;
  name: string;
  image?: string;
  site: string;
  createdAt: string;
  status: string;
}

function Badge({ status }: { status: string }) {
  if (status === "done")
    return <span className="inline-flex items-center gap-1 rounded-full bg-teal/10 px-2 py-0.5 text-xs font-semibold text-teal"><CircleCheck size={12} aria-hidden />Hazır</span>;
  if (status === "error")
    return <span className="inline-flex items-center gap-1 rounded-full bg-brick/10 px-2 py-0.5 text-xs font-semibold text-brick"><TriangleAlert size={12} aria-hidden />Hata</span>;
  return <span className="inline-flex items-center gap-1 rounded-full bg-mist px-2 py-0.5 text-xs font-semibold text-navy-2"><Clock size={12} aria-hidden />Hazırlanıyor</span>;
}

export function AccountSection({ username, kits }: { username: string; kits: OwnKit[] }) {
  const [out, setOut] = useState(false);
  async function logout() {
    setOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload after the session cookie is cleared
    window.location.href = "/";
  }
  return (
    <section aria-labelledby="hesap-title" className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Panelim</p>
          <h1 id="hesap-title" className="mt-1 font-display text-3xl text-navy sm:text-4xl">Merhaba, {username}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full reload starts a fresh run */}
          <a href="/" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brass px-4 font-semibold text-white hover:brightness-110">
            <Plus size={18} aria-hidden /> Yeni Satış Kiti
          </a>
          <button
            type="button"
            onClick={logout}
            disabled={out}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-white px-4 font-medium text-navy hover:bg-mist disabled:opacity-60"
          >
            <LogOut size={18} aria-hidden /> Çıkış
          </button>
        </div>
      </div>

      <div className="mt-6 rounded-2xl bg-navy p-5 text-white">
        <p className="font-semibold">Plan: Deneme (ücretsiz) · 10 dakikada 10 kit</p>
        <p className="mt-1 text-sm text-white/75">Ekip planları: SKU sayısı ve yenileme sıklığına göre</p>
      </div>

      <h2 className="mt-8 font-display text-2xl text-navy">Kitlerim</h2>
      {kits.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-line bg-white p-6 text-muted">
          Henüz kitiniz yok — bir ürün linkiyle başlayın.
        </p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {kits.map((k) => (
            <li key={k.id}>
              <Link href={`/kit/${k.id}`} className="flex h-full gap-3 rounded-2xl border border-line bg-white p-3 transition hover:-translate-y-0.5 hover:shadow-md">
                {k.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img referrerPolicy="no-referrer" src={k.image} alt="" className="h-20 w-20 shrink-0 rounded-lg bg-page object-cover" />
                ) : (
                  <span aria-hidden className="h-20 w-20 shrink-0 rounded-lg bg-mist" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-semibold text-ink">{k.name}</span>
                  <span className="mt-1 block text-xs text-muted">
                    {k.site} · {new Date(k.createdAt).toLocaleDateString("tr-TR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <span className="mt-2 block"><Badge status={k.status} /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
