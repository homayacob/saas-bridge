import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/account/auth-form";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Giriş · Hoelia",
  description: "Hoelia hesabınıza giriş yapın ya da birkaç saniyede ücretsiz hesap oluşturun.",
};

export default async function GirisPage() {
  if (await getSessionUser()) redirect("/panel");
  return (
    <div className="min-h-dvh bg-page">
      <header className="border-b border-line/70">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-navy">
            <span aria-hidden className="block h-6 w-6 rounded-full bg-[radial-gradient(circle_at_35%_30%,#f1dfa8,#c8a24a_45%,#8a6e1e_85%)]" />
            Hoelia
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-6xl flex-col items-center px-4 py-10 sm:py-16">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brass">Kişisel panel</p>
        <h1 className="mt-2 text-center font-display text-3xl text-navy sm:text-4xl">Hesabınıza girin</h1>
        <p className="mt-2 max-w-md text-center text-muted">Kitleriniz ve fiyat ayarlarınız kendi panelinizde saklanır. Hesap açmak 10 saniye sürer.</p>
        <div className="mt-8 flex w-full justify-center">
          <AuthForm />
        </div>
      </main>
    </div>
  );
}
