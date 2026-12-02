import { SavedKits } from "@/components/favorites";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PanelClient } from "@/components/panel-client";
import { AccountSection } from "@/components/account/account-section";
import { getSessionUser } from "@/lib/auth";
import { listKitsByOwner } from "@/lib/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Panelim · Hoelia",
  description: "Kişisel yönetim paneli: kitleriniz, planınız ve fiyat motoru ayarlarınız.",
};

export default async function PanelPage() {
  const user = await getSessionUser();
  if (!user) redirect("/giris");
  const kits = await listKitsByOwner(user.id);
  return (
    <>
      <header className="border-b border-line/70 bg-page/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="/" className="flex items-center gap-2 font-display text-xl font-semibold text-navy">
            <img src="/logo.jpg" alt="" width={32} height={32} className="h-8 w-8 rounded-lg" />
            Hoelia
          </a>
          <a href="/yardim" className="inline-flex min-h-11 items-center text-sm font-medium text-navy-2 hover:underline">Yardım</a>
        </div>
      </header>
      <AccountSection username={user.username} kits={kits} />
      <SavedKits always />
      <PanelClient />
    </>
  );
}
