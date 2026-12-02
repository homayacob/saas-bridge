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
      <AccountSection username={user.username} kits={kits} />
      <SavedKits always />
      <PanelClient />
    </>
  );
}
