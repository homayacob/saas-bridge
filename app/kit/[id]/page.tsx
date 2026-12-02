import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KitView } from "@/components/kit-view";
import { ReloadNote } from "@/components/reload-note";
import { getKit } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const kit = await getKit(id);
  const name = kit?.product?.name;
  return {
    title: name ? `${name} · Satış Kiti · Hazırız` : "Satış Kiti · Hazırız",
    description: kit?.copy?.short ?? "Kaynaklı fiyat, stok ve müşteri sesi ile hazırlanmış Satış Kiti.",
    openGraph: kit?.media.sceneUrl || kit?.product?.images?.[0] ? { images: [kit?.media.sceneUrl ?? kit!.product!.images[0]] } : undefined,
  };
}

export default async function KitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kit = await getKit(id);
  if (!kit) notFound();
  return (
    <>
      {kit.status === "running" && <ReloadNote />}
      <KitView kit={kit} />
    </>
  );
}
