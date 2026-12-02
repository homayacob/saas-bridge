"use client";

import { Eye, EyeOff, Loader2, LogIn, ShieldCheck, UserPlus } from "lucide-react";
import { useState } from "react";
import { cn } from "../format";

type Mode = "login" | "signup";

function check(username: string, password: string): string | null {
  if (!/^[A-Za-z0-9_.-]{3,24}$/.test(username.trim())) return "Kullanıcı adı 3–24 karakter olmalı; yalnızca harf, rakam, _ . - kullanılabilir.";
  if (password.length < 8) return "Şifre en az 8 karakter olmalı.";
  return null;
}

export function AuthForm() {
  const [mode, setMode] = useState<Mode>("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const v = check(username, password);
    if (v) return setError(v);
    setBusy(true);
    setError(null);
    try {
      const r = await fetch(mode === "login" ? "/api/auth/login" : "/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error ?? (mode === "login" ? "Kullanıcı adı veya şifre hatalı." : "Hesap oluşturulamadı."));
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload so server pages see the new session cookie
      window.location.href = "/panel";
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  const tab = (m: Mode, label: string) => (
    <button
      type="button"
      role="tab"
      aria-selected={mode === m}
      onClick={() => {
        setMode(m);
        setError(null);
      }}
      className={cn(
        "min-h-11 flex-1 rounded-lg px-3 text-sm font-semibold transition",
        mode === m ? "bg-navy text-white shadow-sm" : "text-navy-2 hover:bg-mist",
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="w-full max-w-md rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-7">
      <div role="tablist" aria-label="Giriş veya kayıt" className="flex gap-1 rounded-xl bg-page p-1">
        {tab("login", "Giriş yap")}
        {tab("signup", "Hesap oluştur")}
      </div>
      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div>
          <label htmlFor="username" className="text-sm font-semibold text-navy">Kullanıcı adı</label>
          <input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            aria-describedby="username-help"
            className="mt-1 h-11 w-full rounded-lg border border-line bg-page px-3 text-ink outline-none focus-visible:ring-2 focus-visible:ring-navy-2"
          />
          <p id="username-help" className="mt-1 text-xs text-muted">3–24 karakter: harf, rakam, _ . -</p>
        </div>
        <div>
          <label htmlFor="password" className="text-sm font-semibold text-navy">Şifre</label>
          <div className="relative mt-1">
            <input
              id="password"
              type={show ? "text" : "password"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="password-help"
              className="h-11 w-full rounded-lg border border-line bg-page px-3 pr-12 text-ink outline-none focus-visible:ring-2 focus-visible:ring-navy-2"
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              aria-label={show ? "Şifreyi gizle" : "Şifreyi göster"}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-muted hover:text-navy"
            >
              {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
          <p id="password-help" className="mt-1 text-xs text-muted">En az 8 karakter</p>
        </div>
        {error && (
          <p role="alert" className="rounded-lg border border-brick/30 bg-brick/5 p-3 text-sm text-brick">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brass font-semibold text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : mode === "login" ? <LogIn size={18} aria-hidden /> : <UserPlus size={18} aria-hidden />}
          {mode === "login" ? "Giriş yap" : "Hesap oluştur"}
        </button>
      </form>
      <p className="mt-5 flex items-start gap-2 text-xs text-muted">
        <ShieldCheck size={16} aria-hidden className="mt-0.5 shrink-0 text-teal" />
        <span>E-posta istemiyoruz; kişisel veri tutmuyoruz (KVKK). Şifreniz yalnızca şifrelenmiş (hash) olarak saklanır.</span>
      </p>
    </div>
  );
}
